import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const TYPES = { css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml' }

/** Open one page that loads the real site files. An uncaught page error fails the test. */
export async function openTestPage(t, { styles = [], script = '', body = '', ...options } = {}) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  t.after(() => browser.close())
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 }, ...options }), page = await context.newPage(), errors = []
  t.after(() => assert.deepEqual(errors, []))
  page.on('pageerror', error => errors.push(error.message))
  const links = ['vendor/shared-ui-profile.css', ...styles].map(path => `<link rel="stylesheet" href="/${path}">`).join('')
  await page.route('http://localhost/**', async route => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">${links}<body>${body}<script type="module">${script}\nwindow.ready = true</script></body></html>` })
    if (pathname === '/favicon.ico') return route.fulfill({ status: 204 })
    return route.fulfill({ contentType: TYPES[pathname.split('.').at(-1)], body: await readFile(new URL('../site' + pathname, import.meta.url)) })
  })
  await page.goto('http://localhost/')
  await page.waitForFunction(() => window.ready)
  return page
}
