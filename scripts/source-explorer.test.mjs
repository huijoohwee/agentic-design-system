import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import {buildSourceFileTree, flattenVisibleSourceFileTree, expandSourceFolderAncestors, toggleSourceFolderPath} from '../site/source-explorer.js'

test('tree labels share dropdown option geometry and selection on desktop and touch', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await browser.newPage()
    const assets = new Set(['/source-explorer.js', '/source-explorer.css', '/dropdown-menu.js', '/panel-section.js', '/toolbar.css',
      '/toolbar-icons.js', '/icons.json', '/vendor/shared-ui-profile.css'])
    await page.route('http://localhost/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/source-explorer.css">
        <div class="agentic-menu-items"><button id="option">Example</button><button>Second</button></div><div id="tree"></div>
        <script type="module">
          import { menuOptionClassName } from '/dropdown-menu.js';
          import { mountSourceExplorer } from '/source-explorer.js';
          document.querySelector('#option').className = menuOptionClassName(true);
          mountSourceExplorer(document.querySelector('#tree'), {items:[{id:'a',name:'Folder/Example'},{id:'b',name:'Folder/Second'}],selectedId:'b',onOpen(){}});
        </script>` })
      if (!assets.has(path)) return route.abort()
      const mime = path.endsWith('.css') ? 'text/css' : path.endsWith('.json') ? 'application/json' : 'text/javascript'
      return route.fulfill({ contentType: mime, body: await readFile(new URL('../site' + path, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    await page.locator('.agentic-tree-label').first().waitFor()
    await page.locator('.agentic-tree-row').first().evaluate(row => {
      const action = document.createElement('button')
      action.className = 'agentic-tree-action'
      row.append(action)
    })
    for (const width of [1200, 390]) {
      await page.setViewportSize({ width, height: 800 })
      const geometry = await page.evaluate(() => {
        const tree = document.querySelector('.agentic-tree-label[aria-selected=true]'), option = document.querySelector('#option')
        const measure = node => {
          const s = getComputedStyle(node)
          return [s.height, s.minHeight, s.paddingBlockStart, s.paddingBlockEnd, s.paddingInlineStart, s.paddingInlineEnd, s.gap,
            s.borderRadius, s.fontFamily, s.fontSize, s.lineHeight, s.backgroundColor, s.borderTopColor]
        }
        return [measure(tree), measure(option)]
      })
      assert.deepEqual(geometry[0], geometry[1], `option geometry at ${width}px`)
      const controls = await page.evaluate(() => {
        const disclosure = document.querySelector('.agentic-tree-disclosure')
        const option = document.querySelector('#option')
        const glyph = disclosure.querySelector('svg')
        const rect = node => { const r = node.getBoundingClientRect(); return [r.width, r.height] }
        const slot = disclosure.getBoundingClientRect(), label = disclosure.parentElement.querySelector('.agentic-tree-label').getBoundingClientRect()
        const probe = document.createElement('span')
        probe.style.blockSize = 'var(--agentic-control-height)'
        option.parentElement.append(probe)
        const tokenHeight = getComputedStyle(probe).blockSize
        probe.remove()
        const style = getComputedStyle(option)
        return { disclosure: rect(disclosure), optionHeight: rect(option)[1], glyph: rect(glyph),
          centered: slot.top + slot.height / 2 === label.top + label.height / 2,
          padding: [style.paddingBlockStart, style.paddingBlockEnd], tokenHeight }
      })
      assert.equal(controls.disclosure[0], controls.disclosure[1], `square disclosure at ${width}px`)
      assert.ok(controls.disclosure[1] <= controls.optionHeight && controls.centered, `centered disclosure at ${width}px`)
      assert.deepEqual(controls.padding, ['0px', '0px'], `shared block padding at ${width}px`)
      assert.equal(controls.optionHeight, parseFloat(controls.tokenHeight), `shared control height at ${width}px`)
      const rowGaps = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('.agentic-tree-row')]
        const options = [...document.querySelector('.agentic-menu-items').children]
        const gap = (first, second) => second.getBoundingClientRect().top - first.getBoundingClientRect().bottom
        return [gap(rows[0], rows[1]), gap(rows[1], rows[2]), gap(options[0], options[1])]
      })
      assert.ok(rowGaps[2] > 0, 'menu reference has a positive gap')
      assert.deepEqual(rowGaps.slice(0, 2), [rowGaps[2], rowGaps[2]], `tree and menu row spacing at ${width}px`)
      assert.deepEqual(controls.glyph, [16, 16], `glyph size at ${width}px`)
      const insets = await page.locator('.agentic-tree-row').first().evaluate(row => {
        const bounds = row.getBoundingClientRect()
        const disclosure = row.querySelector('.agentic-tree-disclosure').getBoundingClientRect()
        const action = row.querySelector('.agentic-tree-action').getBoundingClientRect()
        return [disclosure.left - bounds.left, bounds.right - action.right]
      })
      assert.ok(insets[0] > 0, `visible inset at ${width}px`)
      assert.equal(insets[0], insets[1], `matching edge insets at ${width}px`)
      const contentWidth = await page.locator('.agentic-tree-row').first().evaluate(row => {
        const plain = row.cloneNode(true)
        plain.querySelector('.agentic-tree-action').remove()
        plain.style.setProperty('--agentic-tree-depth', '0')
        const content = document.createElement('div')
        content.style.width = '100%'
        plain.replaceChildren(content)
        row.parentElement.append(plain)
        const bounds = plain.getBoundingClientRect(), child = content.getBoundingClientRect()
        plain.remove()
        return [bounds.right, child.right]
      })
      assert.equal(contentWidth[0], contentWidth[1], 'Rows without actions retain their full content width')
      await page.locator('.agentic-tree-disclosure').hover()
      assert.notEqual(await page.locator('.agentic-tree-disclosure .agentic-disclosure-control').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)')
    }
    await page.mouse.move(0, 0)
    assert.equal(await page.locator('.agentic-tree-guide').count(), 2, 'each sibling retains its guide control')
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 2, 'selection connects through the first sibling')
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])[data-shape="i"]').count(), 1, 'first sibling continues the guide')
    const continuing = await page.locator('.agentic-tree-guide-line[data-state="selected"][data-shape="i"]').evaluate(guide => ({
      height: parseFloat(getComputedStyle(guide, '::before').height), rowHeight: guide.getBoundingClientRect().height,
      horizontal: getComputedStyle(guide, '::after').content,
      border: getComputedStyle(guide, '::before').borderInlineStartStyle,
    }))
    assert.ok(continuing.height >= continuing.rowHeight, 'I continues through the row')
    assert.equal(continuing.horizontal, 'none', 'I has no horizontal arm')
    assert.equal(continuing.border, 'solid', 'selected guide is solid')
    await page.locator('.agentic-tree-row').nth(1).hover()
    assert.equal(await page.locator('.agentic-tree-guide-line[data-state="selected"]:not([hidden])').count(), 2, 'selection remains visible during hover')
    assert.equal(await page.locator('.agentic-tree-guide-line[data-state="hover"]:not([hidden])').count(), 1, 'hover adds its own path')
    const guideShape = await page.locator('.agentic-tree-guide-line[data-state="hover"][data-shape="l"]').evaluate(guide => {
      const vertical = getComputedStyle(guide, '::before'), horizontal = getComputedStyle(guide, '::after')
      return { height: parseFloat(vertical.height), rowHeight: guide.getBoundingClientRect().height,
        verticalBorder: vertical.borderInlineStartWidth, horizontalBorder: horizontal.borderBlockStartWidth,
        horizontalWidth: parseFloat(horizontal.width), verticalStyle: vertical.borderInlineStartStyle,
        horizontalStyle: horizontal.borderBlockStartStyle }
    })
    assert.ok(guideShape.height < guideShape.rowHeight, 'guide ends at the row center')
    assert.equal(guideShape.verticalStyle, 'dotted', 'hover vertical guide is dotted')
    assert.equal(guideShape.horizontalStyle, 'dotted', 'hover horizontal guide is dotted')
    assert.equal(guideShape.verticalBorder, '1px')
    assert.equal(guideShape.horizontalBorder, '1px')
    assert.ok(guideShape.horizontalWidth > 0, 'guide bends toward its row')
    await page.mouse.move(0, 0)
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])[data-shape="i"]').count(), 1, 'selection restores its path')
    const submenuGap = await page.evaluate(() => {
      const section = document.createElement('div')
      section.innerHTML = '<button>Section</button><menu class="agentic-menu-items agentic-menu-section-children"><li>Choice</li></menu>'
      document.body.append(section)
      const gap = section.lastElementChild.getBoundingClientRect().top - section.firstElementChild.getBoundingClientRect().bottom
      const reference = getComputedStyle(document.querySelector('.agentic-menu-items')).rowGap
      section.remove()
      return [gap, parseFloat(reference)]
    })
    assert.ok(submenuGap[0] > 0, 'expanded choices have a top gap')
    assert.equal(submenuGap[0], submenuGap[1], 'expanded choices use the shared menu gap')
    const menuGuide = await page.evaluate(() => {
      const fixture = document.createElement('section')
      fixture.innerHTML = `<button class="agentic-form-control agentic-menu-option"><svg class="agentic-icon" width="16" height="16"></svg><span>Section</span></button>
        <menu class="agentic-menu-items agentic-menu-section-children"><li><section class="agentic-tree-row" style="--agentic-tree-depth:1">
        <button class="agentic-tree-guide" data-shape="l" data-first="true" style="--agentic-tree-guide-depth:0"><span class="agentic-tree-guide-line" data-state="selected" data-shape="l"></span></button>
        <button class="agentic-tree-label agentic-form-control agentic-menu-option"><svg class="agentic-icon" width="16" height="16"></svg><span>Child</span></button></section></li></menu>`
      document.body.append(fixture)
      const icon = fixture.querySelector('svg').getBoundingClientRect()
      const guideElement = fixture.querySelector('.agentic-tree-guide')
      const guide = guideElement.getBoundingClientRect()
      const label = fixture.querySelector('button > span').getBoundingClientRect()
      const child = fixture.querySelector('.agentic-tree-label svg').getBoundingClientRect()
      const arm = parseFloat(getComputedStyle(guideElement.querySelector('.agentic-tree-guide-line'), '::after').width)
      fixture.remove()
      return [icon.left + icon.width / 2, guide.left + guide.width / 2, label.left, child.left, guide.left + guide.width / 2 + arm]
    })
    assert.equal(menuGuide[0], menuGuide[1], 'menu guide aligns below the section icon center')
    assert.equal(menuGuide[2], menuGuide[3], 'child icon aligns with the section label')
    assert.equal(menuGuide[3], menuGuide[4], 'guide arm ends at the child icon')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 0, 'collapsed descendants have no guides')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide').count(), 2, 'reopening restores sibling guide controls')
    await page.locator('.agentic-tree-row').last().hover()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 2, 'reopened tree restores the hovered path')
    await page.evaluate(async () => {
      const { mountSourceExplorer } = await import('/source-explorer.js')
      const host = document.createElement('div')
      host.id = 'nested-tree'
      document.body.append(host)
      mountSourceExplorer(host, { items: [
        { id: 'first', name: 'Log/First/entry.md' },
        { id: 'current', name: 'Log/Second/current.md' },
      ], selectedId: 'current', onOpen() {} })
    })
    const nested = page.locator('#nested-tree')
    await nested.getByRole('button', { name: 'Expand folder First' }).click()
    await page.locator('#option').focus()
    await page.mouse.move(0, 0)
    for (const [key, shape] of [['folder:Log/First', 'i'], ['file:first', 'i'], ['folder:Log/Second', 'l']]) {
      const guide = nested.locator(`[data-tree-key="${key}"] .agentic-tree-guide:not([hidden])`)
      assert.equal(await guide.getAttribute('data-shape'), shape, `selected path at ${key}`)
      const hit = await guide.evaluate(el => {
        const r = el.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el
      })
      assert.ok(hit, `guide is visible and hit-testable at ${key}`)
    }
  } finally { await browser.close() }
})
test('keeps stable IDs, input order and folder visibility while selecting a nested source', () => {
  const {root} = buildSourceFileTree([{id:'p',name:'Plan/Inputs/Price',active:true},{id:'r',name:'Plan/Report'}])
  const expandedPaths = expandSourceFolderAncestors({expandedPaths:new Set(),selectedFolderPath:'Plan/Inputs'})
  const visible = paths => flattenVisibleSourceFileTree({root, expandedPaths:paths})
  assert.deepEqual(visible(expandedPaths).map(row=>row.path), ['Plan','Plan/Inputs','Plan/Inputs/Price','Plan/Report'])
  assert.equal(visible(expandedPaths)[2].fileId, 'p')
  assert.deepEqual(visible(toggleSourceFolderPath(expandedPaths,'Plan')).map(row=>row.path), ['Plan'])
})

import { indexTreeRows, treeGuideSegments, sourceTreeFileIcon } from '../site/source-explorer.js'
test('guides continue through preceding folders and files to the active branch', () => {
  const index = indexTreeRows([
    { key: 'root', depth: 0 }, { key: 'first', depth: 1 }, { key: 'first/file', depth: 2 },
    { key: 'selected-folder', depth: 1 }, { key: 'selected-file', depth: 2 },
    { key: 'later', depth: 1 }, { key: 'outside', depth: 0 },
  ])
  const guide = (row, active = 'selected-file') => treeGuideSegments(index, row, active).map(({ key, shape, first }) => [key, shape, first])
  assert.deepEqual(guide('root'), [])
  assert.deepEqual(guide('first'), [['root', 'i', true]])
  assert.deepEqual(guide('first/file'), [['root', 'i', false]])
  assert.deepEqual(guide('selected-folder'), [['root', 'l', false]])
  assert.deepEqual(guide('selected-file'), [['selected-folder', 'l', true]])
  assert.deepEqual(guide('later'), [])
  assert.deepEqual(guide('outside'), [])
  assert.deepEqual(guide('first', 'first/file'), [['root', 'l', true]], 'hover changes the path')
  assert.deepEqual(treeGuideSegments(index, 'first', null, 'selected-file'), [{ key: 'root', depth: 0, shape: 'i', first: true, selectedShape: 'i' }])
  assert.deepEqual(treeGuideSegments(index, 'first', 'first/file', 'selected-file'), [
    { key: 'root', depth: 0, shape: 'i', first: true, hoverShape: 'l', selectedShape: 'i' },
  ], 'overlapping paths retain both shapes')
  assert.deepEqual(treeGuideSegments(index, 'selected-file', 'first/file', 'selected-file').map(({ key, selectedShape }) => [key, selectedShape]),
    [['selected-folder', 'l']], 'selected branch remains visible while hovering another branch')
  assert.deepEqual(treeGuideSegments(index, 'first', 'selected-file', 'selected-file').map(({ hoverShape }) => hoverShape),
    [undefined], 'the selected row does not also draw a hover path')
  assert.deepEqual(treeGuideSegments(index, 'missing', 'selected-file'), [])
  assert.equal(sourceTreeFileIcon('example.py'), 'FileCode2')
})

test('last-child and collapsed paths end at their visible row', () => {
  const index = indexTreeRows([
    { key: 'root', depth: 0 }, { key: 'folder', depth: 1 }, { key: 'file', depth: 2 },
    { key: 'other', depth: 1 }, { key: 'tail', depth: 0 },
  ])
  assert.deepEqual(treeGuideSegments(index, 'folder', 'file').map(({ key, shape }) => [key, shape]), [['root', 'l']])
  assert.deepEqual(treeGuideSegments(index, 'file', 'file').map(({ key, shape }) => [key, shape]), [['folder', 'l']])
  assert.deepEqual(treeGuideSegments(index, 'file', 'other').map(({ key, shape }) => [key, shape]), [['root', 'i']])
  assert.deepEqual(treeGuideSegments(index, 'other', 'other').map(({ key, shape }) => [key, shape]), [['root', 'l']])
})

test('section, toolbar and dropdown use the shared control states and spacing', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await browser.newPage()
    const assets = new Set(['/panel-section.js', '/panel-section.css', '/toolbar.css', '/toolbar-icons.js',
      '/dropdown-menu.js', '/native-select.js', '/icons.json', '/vendor/shared-ui-profile.css'])
    await page.route('http://localhost/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <meta name="color-scheme" content="light dark">
        <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/panel-section.css">
        <header class="agentic-toolbar"><button class="agentic-toolbar-item" aria-pressed="true">Selected</button></header>
        <section id="group"></section><label for="choice">Choice</label>
        <select id="choice"><option>List</option><option>Grid</option></select>
        <menu><button class="agentic-form-control agentic-menu-option" aria-selected="true">Selected</button></menu>
        <script type="module">
          import {createPanelSectionsAction, createPanelSectionSummary, setPanelSectionExpanded} from '/panel-section.js';
          import {enhanceSelect} from '/native-select.js';
          const group = document.querySelector('#group');
          const action = createPanelSectionsAction(document, () => {
            const sections = [...group.querySelectorAll('details')], expanded = sections.every(s => !s.open);
            sections.forEach(s => setPanelSectionExpanded(s, expanded)); action.setExpanded(expanded);
          });
          document.querySelector('header').append(action.button);
          for (const title of ['First', 'Second']) {
            const details = document.createElement('details'); details.dataset.agenticSection = '';
            details.append(createPanelSectionSummary(document, title), document.createElement('p')); group.append(details);
          }
          enhanceSelect(document.querySelector('#choice'));
        </script>` })
      if (!assets.has(path)) return route.abort()
      const mime = { js: 'text/javascript', json: 'application/json', css: 'text/css' }
      return route.fulfill({ contentType: mime[path.split('.').pop()], body: await readFile(new URL('../site' + path, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    const expand = page.getByRole('button', { name: 'Expand All' })
    await expand.waitFor()
    for (const width of [1200, 390]) {
      await page.setViewportSize({ width, height: 800 })
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme })
        const colors = await page.evaluate(() => {
          const style = selector => getComputedStyle(document.querySelector(selector))
          return [style('.agentic-toolbar-item[aria-pressed]').backgroundColor,
            style('.agentic-menu-option').backgroundColor, style('.agentic-toolbar').columnGap,
            style('.agentic-toolbar').paddingInlineStart]
        })
        assert.equal(colors[0], colors[1], 'selection uses the same token')
        assert.equal(colors[2], '4px')
        assert.equal(colors[3], '8px')
      }
    }
    await expand.hover()
    const size = await expand.evaluate(node => {
      const rect = node.getBoundingClientRect(), icon = node.querySelector('.agentic-disclosure-control').getBoundingClientRect()
      return [rect.width, rect.height, icon.width, icon.height, getComputedStyle(node).backgroundColor]
    })
    assert.deepEqual(size.slice(0, 4), [48, 48, 48, 48])
    assert.notEqual(size[4], 'rgba(0, 0, 0, 0)')
    await expand.click()
    assert.equal(await page.locator('details[open]').count(), 2)
    const collapse = page.getByRole('button', { name: 'Collapse All' })
    await collapse.click()
    assert.equal(await page.locator('details[open]').count(), 0)
    await page.locator('summary').first().hover()
    assert.notEqual(await page.locator('summary .agentic-disclosure-control').first().evaluate(n => getComputedStyle(n).backgroundColor), 'rgba(0, 0, 0, 0)')
    await page.getByRole('button', { name: 'Choice' }).click()
    assert.equal(await page.getByRole('menuitemradio', { name: 'List', checked: true }).isVisible(), true)
  } finally { await browser.close() }
})
