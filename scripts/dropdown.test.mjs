import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('the native dropdown keeps form values and uses the shared menu in both themes', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } })
    const assets = new Set(['/native-select.js', '/dropdown-menu.js', '/icons.json', '/vendor/shared-ui-profile.css'])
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
    for (const [colorScheme, color] of [['light', 'rgb(59, 130, 246)'], ['dark', 'rgb(96, 165, 250)']]) {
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
