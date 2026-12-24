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
          mountSourceExplorer(document.querySelector('#tree'), {items:[{id:'a',name:'Folder/Example'},{id:'b',name:'Folder/Second'}],selectedId:'a',onOpen(){}});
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
        probe.style.paddingBlock = 'var(--agentic-control-padding-block)'
        option.parentElement.append(probe)
        const tokenPadding = getComputedStyle(probe).paddingBlockStart
        probe.remove()
        const style = getComputedStyle(option)
        return { disclosure: rect(disclosure), optionHeight: rect(option)[1], glyph: rect(glyph),
          centered: slot.top + slot.height / 2 === label.top + label.height / 2,
          padding: [style.paddingBlockStart, style.paddingBlockEnd], tokenPadding }
      })
      assert.equal(controls.disclosure[0], controls.disclosure[1], `square disclosure at ${width}px`)
      assert.ok(controls.disclosure[1] <= controls.optionHeight && controls.centered, `centered disclosure at ${width}px`)
      assert.deepEqual(controls.padding, [controls.tokenPadding, controls.tokenPadding], `shared block padding at ${width}px`)
      assert.ok(parseFloat(controls.tokenPadding) > 0)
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
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 1, 'selection ends at the first sibling')
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').getAttribute('data-shape'), 'i', 'selected first sibling continues its guide')
    const continuing = await page.locator('.agentic-tree-guide:not([hidden])[data-shape="i"]').evaluate(guide => ({
      height: parseFloat(getComputedStyle(guide, '::before').height), rowHeight: guide.getBoundingClientRect().height,
      horizontal: getComputedStyle(guide, '::after').content,
    }))
    assert.ok(continuing.height >= continuing.rowHeight, 'I continues through the row')
    assert.equal(continuing.horizontal, 'none', 'I has no horizontal arm')
    await page.locator('.agentic-tree-row').last().hover()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 1, 'hover shows only the active row')
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])[data-shape="l"]').count(), 1, 'hovered sibling ends its guide')
    const guideShape = await page.locator('.agentic-tree-guide:not([hidden])[data-shape="l"]').evaluate(guide => {
      const vertical = getComputedStyle(guide, '::before'), horizontal = getComputedStyle(guide, '::after')
      return { height: parseFloat(vertical.height), rowHeight: guide.getBoundingClientRect().height,
        verticalBorder: vertical.borderInlineStartWidth, horizontalBorder: horizontal.borderBlockStartWidth,
        horizontalWidth: parseFloat(horizontal.width) }
    })
    assert.ok(guideShape.height < guideShape.rowHeight, 'guide ends at the row center')
    assert.equal(guideShape.verticalBorder, '1px')
    assert.equal(guideShape.horizontalBorder, '1px')
    assert.ok(guideShape.horizontalWidth > 0, 'guide bends toward its row')
    await page.mouse.move(0, 0)
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').getAttribute('data-shape'), 'i', 'selection restores its guide')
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
      fixture.innerHTML = `<button class="agentic-form-control"><svg class="agentic-icon" width="16" height="16"></svg>Section</button>
        <menu class="agentic-menu-items agentic-menu-section-children"><li><section class="agentic-tree-row" style="--agentic-tree-depth:1">
        <button class="agentic-tree-guide" data-shape="l" data-first="true" style="--agentic-tree-guide-depth:0"></button></section></li></menu>`
      document.body.append(fixture)
      const icon = fixture.querySelector('svg').getBoundingClientRect()
      const guide = fixture.querySelector('.agentic-tree-guide').getBoundingClientRect()
      fixture.remove()
      return [icon.left + icon.width / 2, guide.left + guide.width / 2]
    })
    assert.equal(menuGuide[0], menuGuide[1], 'menu guide aligns below the section icon center')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 0, 'collapsed descendants have no guides')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide').count(), 2, 'reopening restores sibling guide controls')
    await page.locator('.agentic-tree-row').last().hover()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 1, 'reopened tree shows only the hovered sibling guide')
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
test('guides follow the active path and preserve visible sibling branches', () => {
  const index = indexTreeRows([
    { key: 'docs', depth: 0 }, { key: 'a', depth: 1 }, { key: 'a/one', depth: 2 },
    { key: 'seeds', depth: 1 }, { key: 'first', depth: 2 }, { key: 'selected', depth: 2 },
    { key: 'after', depth: 2 }, { key: 'outside', depth: 0 },
  ])
  const segments = key => treeGuideSegments(index, key, 'selected').map(({ key, shape, first }) => ({ key, shape, first }))
  assert.deepEqual(segments('docs'), [])
  assert.deepEqual(segments('a'), [])
  assert.deepEqual(segments('a/one'), [])
  assert.deepEqual(segments('seeds'), [])
  assert.deepEqual(segments('first'), [])
  assert.deepEqual(segments('selected'), [{ key: 'seeds', shape: 'i', first: false }])
  assert.deepEqual(segments('after'), [])
  assert.deepEqual(segments('missing'), [])
  assert.deepEqual(treeGuideSegments(index, 'a/one', 'a/one').map(({ key, shape, first }) => ({ key, shape, first })), [
    { key: 'a', shape: 'l', first: true },
  ])
  assert.equal(sourceTreeFileIcon('example.py'), 'FileCode2')
})

test('hover and selection show continuing and terminal branches for folders and files', () => {
  const index = indexTreeRows([
    { key: 'root', depth: 0 }, { key: 'folder-a', depth: 1 },
    { key: 'folder-b', depth: 1 }, { key: 'file-a', depth: 2 },
    { key: 'file-b', depth: 2 }, { key: 'file-c', depth: 2 },
  ])
  const guide = (row, active) => treeGuideSegments(index, row, active).map(({ key, shape }) => [key, shape])
  assert.deepEqual(guide('folder-a', 'folder-a'), [['root', 'i']])
  assert.deepEqual(guide('folder-b', 'folder-b'), [['root', 'l']])
  assert.deepEqual(guide('file-a', 'file-a'), [['folder-b', 'i']])
  assert.deepEqual(guide('file-b', 'file-b'), [['folder-b', 'i']])
  assert.deepEqual(guide('file-c', 'file-c'), [['folder-b', 'l']])
  assert.deepEqual(guide('folder-a', 'file-b'), [])
  assert.deepEqual(guide('folder-b', 'file-b'), [])
  assert.deepEqual(guide('file-c', 'file-b'), [])
})

test('expanded branches turn toward the folder and nested leaves omit distant guides', () => {
  const index = indexTreeRows([
    { key: 'root', depth: 0 }, { key: 'log', depth: 0 }, { key: 'first', depth: 1 },
    { key: 'first/file', depth: 2 }, { key: 'next', depth: 1 }, { key: 'next/file', depth: 2 },
    { key: 'tail', depth: 0 },
  ])
  const guide = key => treeGuideSegments(index, key, key).map(({ key, shape }) => [key, shape])
  assert.deepEqual(guide('first'), [['log', 'l']], 'an expanded branch turns toward its row')
  assert.deepEqual(guide('first/file'), [['first', 'l']], 'a sole child has no distant continuation')
  assert.deepEqual(guide('next'), [['log', 'l']])
  assert.deepEqual(guide('next/file'), [['next', 'l']])
  assert.deepEqual(treeGuideSegments(index, 'first', 'first/file'), [], 'only the active row has a guide')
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
