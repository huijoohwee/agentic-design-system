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

  await t.test('pointer drag previews height and snaps across collapsed, half and full without extra click step', async () => {
    const { context, page } = await open(browser)
    const handle = page.locator('.agentic-sheet-handle')
    assert.equal(await handle.evaluate(el => getComputedStyle(el).touchAction), 'none')

    const settle = () => page.waitForFunction(() => {
      const dock = document.querySelector('#dock')
      return dock.getAnimations().every(a => a.playState !== 'running')
    })
    const dragBy = async deltaY => {
      await settle()
      const box = await handle.boundingBox()
      const x = box.x + box.width / 2, startY = box.y + box.height / 2
      await page.mouse.move(x, startY)
      await page.mouse.down()
      await page.mouse.move(x, startY + deltaY, { steps: 4 })
      const preview = await page.evaluate(() => {
        const dock = document.querySelector('#dock')
        return {
          dragging: dock.dataset.agenticSheetDragging ?? null,
          transition: getComputedStyle(dock).transitionDuration,
          height: dock.getBoundingClientRect().height,
        }
      })
      await page.mouse.up()
      return preview
    }

    await page.locator('#outside').focus()
    const upToHalf = await dragBy(-230)
    assert.equal(upToHalf.dragging, 'true')
    assert.ok(upToHalf.transition.split(',').every(d => d.trim() === '0s'))
    assert.ok(upToHalf.height > 200, 'live preview height ' + upToHalf.height)
    assert.equal(await pos(page), 'half')
    assert.equal(await page.evaluate(() => document.querySelector('#dock').dataset.agenticSheetDragging), undefined)

    await dragBy(-300)
    assert.equal(await pos(page), 'full')

    await dragBy(520)
    assert.equal(await pos(page), 'collapsed')

    await dragBy(-540)
    assert.equal(await pos(page), 'full')

    await dragBy(280)
    assert.equal(await pos(page), 'half')
    assert.deepEqual(await events(page), ['half', 'full', 'collapsed', 'full', 'half'])
    await context.close()
  })

  await t.test('sub-6px movement preserves click cycling and pointercancel aborts drag cleanly', async () => {
    const { context, page } = await open(browser, { reducedMotion: 'reduce' })
    const handle = page.locator('.agentic-sheet-handle')
    const box = await handle.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 4)
    await page.mouse.up()
    assert.equal(await pos(page), 'half')

    await page.evaluate(() => {
      const h = document.querySelector('.agentic-sheet-handle')
      const rect = h.getBoundingClientRect()
      h.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, clientY: rect.top + 10, bubbles: true }))
      h.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientY: rect.top - 260, bubbles: true }))
      h.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, bubbles: true }))
    })
    assert.equal(await pos(page), 'half')
    assert.equal(await page.evaluate(() => document.querySelector('#dock').dataset.agenticSheetDragging), undefined)
    await context.close()
  })

  await t.test('full position and drag stop honor --agentic-floating-panel-block-start-offset below a sticky header', async () => {
    const { context, page } = await open(browser, { viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
    await page.evaluate(() => {
      const style = document.createElement('style')
      style.textContent = `
        #top-bar { position: sticky; top: 0; z-index: 10; block-size: 103px; background: Canvas; }
        #dock { --agentic-floating-panel-block-start-offset: calc(103px + var(--agentic-menu-edge-gap)); }
      `
      const bar = document.createElement('header')
      bar.id = 'top-bar'
      bar.textContent = 'App bar'
      document.body.prepend(bar, style)
    })
    const handle = page.locator('.agentic-sheet-handle')
    const start = await handle.boundingBox()
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(start.x + start.width / 2, 12, { steps: 4 })
    const midTop = await page.evaluate(() => document.querySelector('#dock').getBoundingClientRect().top)
    assert.ok(midTop >= 103, 'drag preview stays below sticky header: ' + midTop)
    await page.mouse.up()

    assert.equal(await pos(page), 'full')
    const settled = await handle.boundingBox()
    assert.ok(settled.y >= 103, 'full handle stays below sticky header: ' + settled.y)
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.className, {
      x: settled.x + settled.width / 2,
      y: settled.y + settled.height / 2,
    })
    assert.equal(hit, 'agentic-sheet-handle')
    await handle.tap()
    assert.equal(await pos(page), 'collapsed')
    await context.close()
  })
})
