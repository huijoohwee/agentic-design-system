import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright'

const site = join(import.meta.dirname, '..', 'site')
const types = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' }
const origin = 'https://sheet.test'
const phone = { viewport: { width: 360, height: 640 }, hasTouch: true }

async function open(browser, contextOptions = {}) {
  const context = await browser.newContext({ ...phone, ...contextOptions })
  await context.route(origin + '/**', route => {
    const path = new URL(route.request().url()).pathname
    try { route.fulfill({ body: readFileSync(join(site, path)), contentType: types[extname(path)] ?? 'text/plain' }) }
    catch { route.fulfill({ status: 404, body: '' }) }
  })
  const page = await context.newPage()
  await page.goto(origin + '/vendor/shared-ui-profile.css')
  await page.setContent(`<link rel="stylesheet" href="${origin}/vendor/shared-ui-profile.css">
    <link rel="stylesheet" href="${origin}/floating-panel.css">
    <button id="opener">Open list</button><button id="outside">Outside</button>
    <section id="dock" class="agentic-panel-bottom-dock"><button id="inside">Row</button></section>
    <dialog id="dlg"><input id="field"></dialog>`)
  await page.evaluate(async origin => {
    const { mountBottomSheet } = await import(origin + '/bottom-sheet.js')
    window.events = []
    window.sheet = mountBottomSheet(document.querySelector('#dock'), {
      label: 'Results', opener: document.querySelector('#opener'), onChange: p => window.events.push(p),
    })
  }, origin)
  return { context, page }
}
const pos = page => page.evaluate(() => document.querySelector('#dock').dataset.agenticSheetPosition)
const events = page => page.evaluate(() => window.events)
const focused = page => page.evaluate(() => document.activeElement.id || document.activeElement.className)

test('bottom sheet controller and CSS', async t => {
  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())

  await t.test('handle click and keys step between collapsed, half and full', async () => {
    const { context, page } = await open(browser)
    assert.equal(await pos(page), 'collapsed')
    const handle = page.locator('.agentic-sheet-handle')
    await handle.focus()
    await page.keyboard.press('ArrowUp'); assert.equal(await pos(page), 'half')
    await page.keyboard.press('ArrowUp'); assert.equal(await pos(page), 'full')
    await page.keyboard.press('ArrowUp'); assert.equal(await pos(page), 'full')
    await page.keyboard.press('ArrowDown'); assert.equal(await pos(page), 'half')
    await page.keyboard.press('End'); assert.equal(await pos(page), 'full')
    await page.keyboard.press('Home'); assert.equal(await pos(page), 'collapsed')
    await page.keyboard.press('ArrowDown'); assert.equal(await pos(page), 'collapsed')
    await handle.click(); assert.equal(await pos(page), 'half')
    await handle.click(); assert.equal(await pos(page), 'full')
    await handle.click(); assert.equal(await pos(page), 'collapsed')
    assert.deepEqual(await events(page), ['half', 'full', 'half', 'full', 'collapsed', 'half', 'full', 'collapsed'])
    await context.close()
  })

  await t.test('Escape steps down, is a no-op at collapsed, and returns focus to the opener', async () => {
    const { context, page } = await open(browser)
    await page.locator('#opener').click()
    assert.equal(await pos(page), 'half')
    await page.locator('.agentic-sheet-handle').focus()
    await page.keyboard.press('End')
    await page.locator('#inside').focus()
    await page.keyboard.press('Escape')
    assert.equal(await pos(page), 'half'); assert.equal(await focused(page), 'opener')
    await page.locator('#inside').focus()
    await page.keyboard.press('Escape')
    assert.equal(await pos(page), 'collapsed')
    const before = (await events(page)).length
    await page.locator('#inside').focus()
    await page.keyboard.press('Escape')
    assert.equal(await pos(page), 'collapsed'); assert.equal(await focused(page), 'inside')
    assert.equal((await events(page)).length, before)
    await context.close()
  })

  await t.test('Escape inside an open dialog and during IME composition leaves the sheet alone', async () => {
    const { context, page } = await open(browser)
    await page.evaluate(() => window.sheet.setPosition('full'))
    await page.evaluate(() => document.querySelector('#dock').append(document.querySelector('#dlg')))
    await page.evaluate(() => document.querySelector('#dlg').showModal())
    await page.keyboard.press('Escape')
    assert.equal(await pos(page), 'full')
    await page.evaluate(() => document.querySelector('#dlg').close())
    await page.locator('#inside').focus()
    await page.evaluate(() => document.querySelector('#inside').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, composed: true, cancelable: true })))
    assert.equal(await pos(page), 'full')
    await context.close()
  })

  await t.test('the host can set the position while open, without moving focus', async () => {
    const { context, page } = await open(browser)
    await page.locator('#outside').focus()
    await page.evaluate(() => window.sheet.setPosition('half'))
    await page.evaluate(() => window.sheet.setPosition('full'))
    await page.evaluate(() => window.sheet.setPosition('full'))
    assert.equal(await pos(page), 'full'); assert.equal(await focused(page), 'outside')
    assert.deepEqual(await events(page), ['half', 'full'])
    assert.equal(await page.locator('#opener').getAttribute('aria-expanded'), 'true')
    assert.equal(await page.locator('.agentic-sheet-handle').getAttribute('aria-expanded'), 'true')
    await assert.rejects(page.evaluate(() => window.sheet.setPosition('tall')), /Unknown BottomSheet position/)
    await context.close()
  })

  await t.test('handle and collapsed sheet are at least 48 px', async () => {
    const { context, page } = await open(browser)
    const box = await page.locator('.agentic-sheet-handle').boundingBox()
    assert.ok(box.width >= 48 && box.height >= 48, JSON.stringify(box))
    const dock = await page.locator('#dock').boundingBox()
    assert.ok(dock.height >= 48, 'collapsed sheet height ' + dock.height)
    await context.close()
  })

  await t.test('the sheet animates, and not under prefers-reduced-motion', async () => {
    const read = page => page.evaluate(() => getComputedStyle(document.querySelector('#dock')).transitionDuration)
    const normal = await open(browser)
    assert.notEqual((await read(normal.page)).split(',')[0].trim(), '0s')
    await normal.context.close()
    const reduced = await open(browser, { reducedMotion: 'reduce' })
    assert.ok((await read(reduced.page)).split(',').every(d => d.trim() === '0s'))
    await reduced.context.close()
  })
})
