import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('shared menu sections expand and collapse with nested keyboard focus', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    const assets = new Set(['/dropdown-menu.js', '/toolbar-icons.js', '/icons.json', '/vendor/shared-ui-profile.css'])
    await page.route('http://localhost/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <link rel="stylesheet" href="/vendor/shared-ui-profile.css">
        <menu class="agentic-menu" id="menu" aria-label="Areas"></menu><script type="module">
        import {createMenuSection, createMenuOption, bindMenuKeyboard} from '/dropdown-menu.js';
        const root = createMenuSection({id:'country', label:'Malaysia', description:'Adm 0'});
        const state = createMenuSection({id:'state', label:'Sabah', description:'Adm 1'});
        const leaf = createMenuOption({label:'Sandakan', description:'Adm 2', role:'menuitemcheckbox', selected:false, reserveIndicator:true});
        state.group.append(leaf.element); root.group.append(state.element); menu.append(root.element);
        bindMenuKeyboard(menu); root.button.focus();</script>` })
      if (!assets.has(path)) return route.abort()
      const mime = { js: 'text/javascript', json: 'application/json', css: 'text/css' }
      return route.fulfill({ contentType: mime[path.split('.').pop()], body: await readFile(new URL('../site' + path, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    const country = page.getByRole('menuitem', { name: 'Malaysia' }), state = page.getByRole('menuitem', { name: 'Sabah' })
    const district = page.getByRole('menuitemcheckbox', { name: 'Sandakan' })
    assert.equal(await state.isVisible(), false)
    await country.press('ArrowRight'); assert.equal(await country.getAttribute('aria-expanded'), 'true')
    const spacing = await page.evaluate(() => ({
      root: getComputedStyle(document.querySelector('menu')).rowGap,
      nested: getComputedStyle(document.querySelector('#country')).rowGap,
    }))
    assert.equal(spacing.nested, spacing.root)
    assert.notEqual(spacing.root, 'normal')
    await country.press('ArrowRight'); assert.equal(await state.evaluate(node => node === document.activeElement), true)
    await state.press('Enter'); await state.press('ArrowRight')
    assert.equal(await district.getAttribute('aria-description'), 'Adm 2')
    assert.equal(await district.getAttribute('aria-checked'), 'false')
    assert.equal(await district.locator('.agentic-menu-mark').evaluate(node => node.style.visibility), 'hidden')
    const badges = await page.locator('.agentic-menu-section-description').evaluateAll(nodes => nodes.map(node => {
      const style = getComputedStyle(node)
      return [style.display, style.borderTopWidth, style.borderRadius, node.getBoundingClientRect().height]
    }))
    assert.ok(badges.length >= 3 && badges.every(badge => badge[0] === 'flex' && badge[1] !== '0px' && badge[2] !== '0px' && badge[3] === badges[0][3]))
    assert.equal(await district.evaluate(node => node === document.activeElement), true)
    await district.press('ArrowLeft'); assert.equal(await state.getAttribute('aria-expanded'), 'false')
    assert.equal(await state.evaluate(node => node === document.activeElement), true)
    await state.press('ArrowLeft'); assert.equal(await country.getAttribute('aria-expanded'), 'false')
    assert.equal(await district.isVisible(), false)
  } finally { await browser.close() }
})

test('the native dropdown keeps form values and uses the shared menu in both themes', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    const assets = new Set(['/native-select.js', '/dropdown-menu.js', '/toolbar-icons.js', '/icons.json', '/vendor/shared-ui-profile.css'])
    await page.route('http://localhost/**', async route => {
      const pathname = new URL(route.request().url()).pathname
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <meta name="color-scheme" content="light dark"><link rel="stylesheet" href="/vendor/shared-ui-profile.css">
        <form class="agentic-form-controls">
          <label for="venue">Venue</label>
          <select id="venue" name="venue"><option>Local replay</option><option disabled>Unavailable</option><option>Archive</option></select>
          <label for="kind">Order type</label><select id="kind"><option>Limit</option></select>
        </form>
        <script type="module">import { enhanceSelects } from '/native-select.js'; enhanceSelects();</script>` })
      if (!assets.has(pathname)) return route.abort()
      const mime = { js: 'text/javascript', json: 'application/json', css: 'text/css' }
      return route.fulfill({ contentType: mime[pathname.split('.').pop()], body: await readFile(new URL('../site' + pathname, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    const trigger = page.getByRole('button', { name: 'Venue', exact: true })
    const menu = page.getByRole('menu', { name: 'Venue', exact: true })
    const chosen = menu.getByRole('menuitemradio', { name: 'Local replay', checked: true })
    assert.equal(await trigger.getAttribute('data-agentic-select'), 'true')
    assert.equal(await page.locator('#venue').isVisible(), false)
    for (const [colorScheme, color] of [['light', 'oklch(0.623 0.214 259.815)'], ['dark', 'oklch(0.707 0.165 254.624)']]) {
      await page.emulateMedia({ colorScheme })
      await trigger.press('Enter')
      assert.deepEqual(await chosen.evaluate(node => {
        const style = getComputedStyle(node)
        return [style.borderTopWidth, style.borderTopColor, node === document.activeElement]
      }), ['1px', color, true])
      await chosen.press('Escape')
      assert.equal(await menu.isVisible(), false)
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true)
    }
    await trigger.press('Enter')
    await chosen.press('ArrowDown')
    const next = menu.getByRole('menuitemradio', { name: 'Archive' })
    assert.equal(await next.evaluate(node => node === document.activeElement), true)
    await next.press('Enter')
    assert.equal(await page.locator('form').evaluate(node => new FormData(node).get('venue')), 'Archive')
    await trigger.press('Enter')
    await page.getByRole('button', { name: 'Order type' }).press('Enter')
    assert.equal(await menu.isVisible(), false)
    assert.equal(await page.getByRole('menu', { name: 'Order type' }).isVisible(), true)
  } finally { await browser.close() }
})
