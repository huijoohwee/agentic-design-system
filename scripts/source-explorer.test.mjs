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
        <button id="option">Example</button><div id="tree"></div>
        <script type="module">
          import { menuOptionClassName } from '/dropdown-menu.js';
          import { mountSourceExplorer } from '/source-explorer.js';
          document.querySelector('#option').className = menuOptionClassName(true);
          mountSourceExplorer(document.querySelector('#tree'), {items:[{id:'a',name:'Folder/Example'}],selectedId:'a',onOpen(){}});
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
          return [s.height, s.minHeight, s.paddingInlineStart, s.paddingInlineEnd, s.gap,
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
        return { disclosure: rect(disclosure), optionHeight: rect(option)[1], glyph: rect(glyph) }
      })
      assert.deepEqual(controls.disclosure, [controls.optionHeight, controls.optionHeight], `disclosure size at ${width}px`)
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
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 1, 'selected file shows its ancestor guide')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 0, 'collapsed descendants have no guides')
    await page.locator('.agentic-tree-disclosure').click()
    assert.equal(await page.locator('.agentic-tree-guide:not([hidden])').count(), 1, 'reopening restores the selected guide')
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
test('guides connect visible ancestors to selection and hover in both tree surfaces', () => {
  const index = indexTreeRows([
    { key: 'docs', depth: 0 }, { key: 'a', depth: 1 }, { key: 'a/one', depth: 2 },
    { key: 'seeds', depth: 1 }, { key: 'first', depth: 2 }, { key: 'selected', depth: 2 },
    { key: 'after', depth: 2 }, { key: 'outside', depth: 0 },
  ])
  const segments = (key, targets = ['selected']) => treeGuideSegments(index, key, targets).map(row => row.key)
  assert.deepEqual(segments('a/one'), ['docs'])
  assert.deepEqual(segments('first'), ['docs', 'seeds'])
  assert.deepEqual(segments('selected'), ['docs', 'seeds'])
  assert.deepEqual(segments('after'), [])
  assert.deepEqual(segments('after', ['selected', 'after']), ['docs', 'seeds'])
  assert.deepEqual(segments('first', ['missing']), [])
  assert.equal(sourceTreeFileIcon('example.py'), 'FileCode2')
})
