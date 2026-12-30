import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createNotice, createRegionMessage, NOTICE_ICONS, noticeRole, REGION_STATES } from '../site/feedback.js'
import { openTestPage } from './test-page.mjs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('each intent has one shared icon, and only bad news interrupts', () => {
  const { icons } = JSON.parse(read('site/icons.json'))
  for (const icon of Object.values(NOTICE_ICONS)) assert.ok(icons[icon], icon)
  assert.deepEqual(Object.keys(NOTICE_ICONS).filter(intent => noticeRole(intent) === 'alert'), ['danger'])
  const doc = { createElement: () => ({ dataset: {}, append() {}, setAttribute() {} }) }
  assert.throws(() => createNotice({ message: ' ' }, doc), TypeError)
  assert.throws(() => createNotice({ message: 'Saved', intent: 'error' }, doc), RangeError)
  assert.throws(() => createNotice({ message: 'Saved', actions: 'Undo' }, doc), TypeError)
  assert.throws(() => createRegionMessage({ state: 'ready', title: 'Done' }, doc), RangeError)
  assert.throws(() => createRegionMessage({ state: 'empty' }, doc), TypeError)
  assert.throws(() => createRegionMessage({ state: 'loading', title: 'Loading', lines: 40 }, doc), RangeError)
  const adapter = read('packages/react-feedback/src/index.tsx')
  assert.match(adapter, /NOTICE_ICONS\[intent\]/u)
  assert.match(adapter, /role=\{noticeRole\(intent\)\}/u)
})

test('a status tag and a notice take their colors from the same intent', () => {
  const css = read('site/vendor/shared-ui-profile.css')
  for (const intent of ['primary', 'success', 'info', 'example', 'warning', 'danger']) {
    assert.ok(css.includes(`:is(.agentic-status, .agentic-notice)[data-intent="${intent}"] { --agentic-intent-text: var(--agentic-intent-${intent}-text);`), intent)
  }
  assert.doesNotMatch(read('site/feedback.css'), /data-intent|--agentic-intent-(?!text|bg|border)/u)
})

test('notices and region messages say their state in words, and never parse text as markup', async t => {
  const page = await openTestPage(t, { styles: ['feedback.css'], body: '<main></main>', script: `
    import { createNotice, createRegionMessage } from '/feedback.js'
    window.log = []
    const add = node => document.querySelector('main').append(node)
    const saved = createNotice({ intent: 'success', message: '<b>Saved</b>', onDismiss: () => saved.remove() })
    add(saved)
    add(createNotice({ intent: 'danger', title: 'Upload failed', message: 'Try a smaller file.', actions: [{ label: 'Choose a file', onAction: () => window.log.push('choose') }] }))
    add(createRegionMessage({ state: 'loading', title: 'Finding places…', lines: 2 }))
    add(createRegionMessage({ state: 'empty', title: 'No places', detail: 'Saved places appear here.', icon: 'Search' }))
    add(createRegionMessage({ state: 'error', title: 'Places did not load', action: { label: 'Try again', onAction: () => window.log.push('retry') } }))` })
  assert.deepEqual(REGION_STATES, ['loading', 'empty', 'error'])
  assert.equal(await page.locator('b').count(), 0)
  assert.deepEqual(await page.getByRole('alert').evaluateAll(nodes => nodes.map(node => node.className)), ['agentic-notice', 'agentic-region-message'])
  assert.equal(await page.getByRole('status').count(), 3)
  assert.equal(await page.locator('.agentic-placeholder').getAttribute('aria-hidden'), 'true')
  // One line of a notice is one shared row high, with or without a close button.
  assert.equal(await page.locator('.agentic-notice').first().evaluate(node => node.getBoundingClientRect().height), 38)
  await page.getByRole('button', { name: 'Close' }).click()
  assert.equal(await page.locator('.agentic-notice').count(), 1)
  await page.getByRole('button', { name: 'Choose a file' }).click()
  await page.getByRole('button', { name: 'Try again' }).click()
  assert.deepEqual(await page.evaluate(() => window.log), ['choose', 'retry'])
})

const notificationPage = (t, options) => openTestPage(t, { styles: ['feedback.css', 'dialog-shell.css'],
  body: '<button id="start">Start</button><dialog class="agentic-dialog-shell"><button id="inside">Inside</button></dialog>', script: `
    import * as feedback from '/feedback.js'
    Object.assign(window, feedback)`, ...options })

test('notifications share one region, are announced, update in place and keep what needs a decision', async t => {
  const page = await notificationPage(t), items = page.locator('.agentic-notifications li'), texts = () => items.allTextContents()
  const say = options => page.evaluate(value => window.notify(value), options)
  await say({ id: 'export', message: 'Exporting…', busy: true })
  assert.equal(await page.locator('.agentic-notifications').evaluate(node => node.matches(':popover-open')), true)
  await page.waitForFunction(() => document.querySelector('.agentic-notifications > [role=status]').textContent.includes('Exporting…'))
  assert.equal(await page.locator('.agentic-notifications .agentic-busy').count(), 1)
  await say({ id: 'export', intent: 'success', message: 'Exported.' })
  assert.deepEqual(await texts(), ['Exported.'])
  await say({ intent: 'danger', title: 'Sync stopped', message: 'Check your connection.' })
  await page.waitForFunction(() => document.querySelector('.agentic-notifications > [role=alert]').textContent.includes('Sync stopped. Check your connection.'))
  // The words are announced once, by the live region, so the visible notice carries no role.
  assert.equal(await page.locator('.agentic-notifications li [role]').count(), 0)
  await page.evaluate(() => window.dismissNotification('export'))
  for (const message of ['Copied.', 'Moved.', 'Pasted.']) await say({ message })
  assert.deepEqual(await texts(), ['Sync stoppedCheck your connection.', 'Moved.', 'Pasted.'], 'an older error stays, and a routine notice makes room')
  // A second copy of the module on the same page finds the same region.
  await page.evaluate(async () => { const copy = await import('/feedback.js?second'); copy.clearNotifications(); copy.notify({ message: 'From a second bundle.' }) })
  assert.equal(await page.locator('.agentic-notifications').count(), 1)
  assert.deepEqual(await texts(), ['From a second bundle.'])
  await assert.rejects(say({ message: 'Later', timeout: -1 }), /timeout/u)
  // The region never blocks the page behind it.
  await page.evaluate(() => window.clearNotifications())
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.agentic-notifications')).pointerEvents), 'none')
})

test('routine notifications leave after a while, but not while someone is reading or using them', async t => {
  const page = await notificationPage(t), items = page.locator('.agentic-notifications li')
  await page.clock.install()
  await page.locator('#start').focus()
  const say = options => page.evaluate(value => window.notify(value), options)
  await say({ id: 'copied', message: 'Copied.' })
  await say({ id: 'review', message: 'Two files changed.', actions: [{ label: 'Review' }] })
  await page.clock.runFor(5000)
  assert.equal(await items.count(), 2)
  await items.first().hover()
  await page.clock.runFor(20000)
  assert.equal(await items.count(), 2, 'time stops under the pointer')
  await page.mouse.move(5, 5)
  await page.clock.runFor(7000)
  assert.deepEqual(await items.allTextContents(), ['Two files changed.Review'], 'one with an action stays')
  await say({ id: 'moved', message: 'Moved.' })
  const close = items.last().getByRole('button', { name: 'Close' })
  await page.locator('#start').focus()
  await close.focus()
  await page.clock.runFor(20000)
  assert.equal(await items.count(), 2, 'time stops while it has focus')
  await close.press('Escape')
  assert.deepEqual(await items.allTextContents(), ['Two files changed.Review'])
  assert.equal(await items.first().evaluate(node => node.contains(document.activeElement)), true)
  await page.keyboard.press('Escape')
  assert.equal(await items.count(), 0)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'start', 'focus goes back to where it came from')
  // Not every browser reports that a removed element lost the focus. Time must start again all the same.
  await page.evaluate(() => addEventListener('focusout', event => event.stopImmediatePropagation(), { capture: true }))
  await say({ message: 'Shared.' })
  await items.first().getByRole('button', { name: 'Close' }).focus()
  await page.keyboard.press('Escape')
  await say({ message: 'Saved.' })
  await page.clock.runFor(7000)
  assert.equal(await items.count(), 0)
})

test('a notification stays usable while a modal dialog is open, and outlives it', async t => {
  const page = await notificationPage(t)
  await page.evaluate(() => { document.querySelector('dialog').showModal(); window.notify({ intent: 'danger', message: 'Not saved.' }) })
  assert.equal(await page.locator('dialog .agentic-notifications').count(), 1)
  const close = page.getByRole('button', { name: 'Close' })
  assert.equal(await close.evaluate(node => { const { x, y, width, height } = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(x + width / 2, y + height / 2)) }), true)
  await page.evaluate(() => document.querySelector('dialog').close())
  await page.waitForFunction(() => document.querySelector('body > .agentic-notifications')?.matches(':popover-open'))
  await close.click()
  assert.equal(await page.locator('.agentic-notifications li').count(), 0)
  // A host can also remove an open dialog without closing it.
  await page.evaluate(() => { const dialog = document.querySelector('dialog'); dialog.showModal(); window.notify({ intent: 'danger', message: 'Still not saved.' }); dialog.remove() })
  await page.waitForFunction(() => document.querySelector('body > .agentic-notifications')?.matches(':popover-open'))
  assert.equal(await page.getByText('Still not saved.', { exact: true }).first().isVisible(), true)
})

test('a bar that shows no amount cannot be mistaken for one', async t => {
  const page = await openTestPage(t, { styles: ['feedback.css'], reducedMotion: 'reduce',
    body: '<progress class="agentic-progress" aria-label="Upload" value="40" max="100"></progress><progress class="agentic-progress" aria-label="Scan"></progress>' })
  const fill = name => page.getByRole('progressbar', { name }).evaluate(node => { const css = getComputedStyle(node); return [css.backgroundImage.split('(')[0], css.animationName] })
  assert.deepEqual(await fill('Upload'), ['none', 'none'])
  assert.deepEqual(await fill('Scan'), ['repeating-linear-gradient', 'none'])
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.deepEqual(await fill('Scan'), ['linear-gradient', 'agentic-progress'])
})
