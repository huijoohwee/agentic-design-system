import assert from 'node:assert/strict'
import test from 'node:test'
import { openTestPage } from './test-page.mjs'

const styles = ['toolbar.css', 'floating-panel.css', 'collection-layout.css', 'field.css', 'dialog-shell.css', 'rich-text.css', 'command-ribbon.css', 'worksheet.css']
const TABS = `[{ key: 'home', label: 'Home', groups: [{ label: 'Font', columns: [
    { id: 'paste', label: 'Paste', icon: 'ClipboardPaste', size: 'large', kind: 'split', items: [{ id: 'values', label: 'Paste values' }] },
    [[{ id: 'size', label: 'Font size', kind: 'select', width: 'narrow', options: [{ value: '11', label: '11' }, { value: '14', label: '14' }] }],
      [{ id: 'bold', label: 'Bold', icon: 'Bold', size: 'icon', kind: 'toggle', shortcut: 'Ctrl+B' }, { id: 'fill', label: 'Fill color', icon: 'PaintBucket', size: 'icon', kind: 'color', clearLabel: 'No fill' }]]] }] },
  { key: 'view', label: 'View', groups: [{ label: 'Show', columns: [[{ id: 'lines', label: 'Gridlines', kind: 'check' }]] }] }]`

const ribbonPage = (t, options = {}) => openTestPage(t, { styles, body: '<div id="ribbon"></div><p id="out"></p>', script: `
  import { mountCommandRibbon } from '/command-ribbon.js'
  window.calls = []
  window.ribbon = mountCommandRibbon(document.querySelector('#ribbon'), { label: 'Workbook', tabs: ${TABS}, onCommand: (id, value) => window.calls.push([id, value ?? null]) })`, ...options })
const calls = page => page.evaluate(() => window.calls.splice(0))

test('a ribbon reports commands and shows only the state its host sets', async t => {
  const page = await ribbonPage(t), bold = page.getByRole('button', { name: 'Bold' })
  await bold.click()
  assert.deepEqual(await calls(page), [['bold', true]])
  assert.equal(await bold.getAttribute('aria-pressed'), 'false', 'the host decides what is pressed')
  await page.evaluate(() => window.ribbon.update({ bold: { pressed: true }, size: { value: '14' }, lines: { checked: true }, paste: { disabled: true }, fill: { color: '#f59e0b' } }))
  assert.equal(await bold.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.getByLabel('Font size').inputValue(), '14')
  assert.deepEqual([await page.getByRole('button', { name: 'Paste', exact: true }).isDisabled(), await page.getByRole('button', { name: 'Paste choices' }).isDisabled()], [true, true])
  await page.getByRole('button', { name: 'Fill color', exact: true }).click()
  await page.getByLabel('Font size').selectOption('11')
  await page.getByRole('tab', { name: 'View' }).click()
  await page.getByRole('checkbox', { name: 'Gridlines' }).uncheck()
  assert.deepEqual(await calls(page), [['fill', '#f59e0b'], ['size', '11'], ['lines', false]])
  assert.equal(await page.evaluate(() => { try { window.ribbon.update({ missing: {} }) } catch (error) { return error.name } }), 'RangeError')
})

test('the ribbon has one tab stop for its commands, and folds away', async t => {
  const page = await ribbonPage(t), name = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent)
  await page.getByRole('tab', { name: 'Home' }).focus()
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab')
  assert.equal(await name(), 'Paste')
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
  assert.equal(await name(), 'Font size')
  await page.keyboard.press('ArrowRight')
  assert.equal(await name(), 'Bold')
  await page.keyboard.press('End')
  assert.equal(await name(), 'Fill color choices')
  await page.keyboard.press('ArrowRight')
  assert.equal(await name(), 'Paste', 'the arrows wrap')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement === document.body || !document.activeElement.closest('#ribbon')), true)
  const fold = page.getByRole('button', { name: 'Hide the ribbon' })
  await fold.click()
  assert.equal(await page.getByRole('button', { name: 'Bold' }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Show the ribbon' }).getAttribute('aria-expanded'), 'false')
  await page.getByRole('tab', { name: 'View' }).click()
  assert.equal(await page.getByRole('checkbox', { name: 'Gridlines' }).isVisible(), true, 'a tab shows its commands again')
})

test('a ribbon menu and palette open under their button, one at a time, and apply one choice', async t => {
  const page = await ribbonPage(t), more = page.getByRole('button', { name: 'Paste choices' }), colors = page.getByRole('button', { name: 'Fill color choices' })
  await more.click()
  assert.equal(await more.getAttribute('aria-expanded'), 'true')
  const gap = await page.evaluate(() => { const menu = document.querySelector('[role="menu"]').getBoundingClientRect(), button = document.querySelector('[aria-label="Paste choices"]').getBoundingClientRect(); return [Math.abs(menu.left - button.left) <= 8, menu.top >= button.bottom] })
  assert.deepEqual(gap, [true, true])
  await page.keyboard.press('Enter')
  assert.deepEqual(await calls(page), [['values', null]])
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Paste choices', 'the focus returns')
  await colors.click()
  await more.click()
  assert.deepEqual([await page.getByRole('dialog').count(), await page.getByRole('menu').count()], [0, 1])
  await page.keyboard.press('Escape')
  await colors.click()
  await page.getByRole('button', { name: 'Choose #22c55e' }).click()
  assert.deepEqual(await calls(page), [['fill', '#22c55e']])
  await colors.click()
  await page.getByLabel('Red').fill('10'); await page.getByLabel('Green').fill('20')
  assert.deepEqual(await calls(page), [], 'mixing a color is one edit')
  await page.getByRole('button', { name: 'Done' }).click()
  assert.deepEqual(await calls(page), [['fill', '#0a1400']])
  await colors.click()
  await page.getByRole('button', { name: 'No fill' }).click()
  assert.deepEqual(await calls(page), [['fill', null]])
})

test('on a phone each ribbon group is one row of finger-sized controls', async t => {
  const page = await ribbonPage(t, { viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true })
  const box = await page.evaluate(() => ({ page: document.querySelector('.agentic-ribbon-page').getBoundingClientRect().height, button: document.querySelector('.agentic-ribbon-button').getBoundingClientRect().height, wide: document.documentElement.scrollWidth <= innerWidth }))
  assert.ok(box.button >= 44 && box.page < 80 && box.wide, JSON.stringify(box))
})

test('a context menu opens at the pointer and from the keyboard, and leaves other places to the browser', async t => {
  const page = await openTestPage(t, { styles, body: '<div id="area" tabindex="0" style="inline-size:300px;block-size:200px">Cells</div><p id="other">Other</p>', script: `
    import { bindContextMenu } from '/command-menu.js'
    window.chosen = []
    bindContextMenu(document.body, event => event.target.id === 'area' ? { label: 'Cell commands', onSelect: (id, value) => window.chosen.push([id, value ?? null]), items: [
      { id: 'cut', label: 'Cut', icon: 'Scissors', shortcut: 'Ctrl+X' }, { id: 'paste', label: 'Paste', disabled: true }, { separator: true },
      { label: 'Insert', items: [{ id: 'row', value: 1, label: 'Row above' }] }, { id: 'wrap', label: 'Wrap', checked: true }] } : null)` })
  await page.mouse.click(120, 90, { button: 'right' })
  const menu = page.getByRole('menu', { name: 'Cell commands' }), at = await menu.boundingBox()
  assert.ok(Math.abs(at.x - 120) <= 8 && at.y >= 90 && at.y <= 110, JSON.stringify(at))
  assert.equal(await page.getByRole('menuitem', { name: 'Cut' }).getAttribute('aria-keyshortcuts'), 'Ctrl+X')
  assert.equal(await page.getByRole('menuitemcheckbox', { name: 'Wrap' }).getAttribute('aria-checked'), 'true')
  await page.getByRole('menuitem', { name: 'Insert' }).click()
  await page.getByRole('menuitem', { name: 'Row above' }).click()
  assert.deepEqual(await page.evaluate(() => window.chosen), [['row', 1]])
  assert.equal(await page.locator('.agentic-menu-point').count(), 0)
  await page.locator('#other').click({ button: 'right' })
  assert.equal(await page.getByRole('menu').count(), 0)
})

test('a form dialog returns typed values, keeps a refused answer, and hides fields that do not apply', async t => {
  const page = await openTestPage(t, { styles, body: '<button id="open">Open</button>', script: `
    import { openDialog, openFormDialog } from '/dialog.js'
    window.saved = []
    const fields = [{ key: 'kind', label: 'Kind', kind: 'select', options: ['Step', { value: 'stop', label: 'Stop' }] }, { key: 'step', label: 'Step value', kind: 'number', value: 2, required: true, visible: values => values.kind === 'Step' },
      { key: 'deep', label: 'Also hidden cells', kind: 'check' }]
    document.querySelector('#open').onclick = () => openFormDialog({ title: 'Fill a series', fields, submitLabel: 'Fill', onSubmit: values => { if (values.step === 0) throw new Error('Use a step other than zero.'); window.saved.push(values) } })
    window.ask = () => openDialog({ title: 'Delete the sheet?', content: document.createTextNode('This removes it.'), actions: [{ label: 'Keep' }, { label: 'Check first', onAction: () => false }] })` })
  await page.getByRole('button', { name: 'Open' }).click()
  const dialog = page.getByRole('dialog', { name: 'Fill a series' })
  await dialog.getByLabel('Step value').fill('0')
  await dialog.getByRole('button', { name: 'Fill' }).click()
  assert.equal(await dialog.getByText('Use a step other than zero.').isVisible(), true)
  await dialog.getByLabel('Step value').fill('')
  await page.keyboard.press('Enter')
  assert.equal(await dialog.isVisible(), true, 'a missing answer stays in the dialog')
  await dialog.getByLabel('Kind').selectOption('stop')
  assert.equal(await dialog.getByLabel('Step value').isVisible(), false)
  await dialog.getByLabel('Kind').selectOption('Step')
  await dialog.getByLabel('Step value').fill('1.5'); await dialog.getByLabel('Also hidden cells').check()
  await dialog.getByRole('button', { name: 'Fill' }).click()
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert.deepEqual(await page.evaluate(() => window.saved), [{ kind: 'Step', step: 1.5, deep: true }])
  assert.deepEqual([await page.locator('dialog').count(), await page.evaluate(() => document.activeElement.id)], [0, 'open'])
  await page.evaluate(() => { window.ask() })
  await page.getByRole('button', { name: 'Check first' }).click()
  assert.equal(await page.getByRole('dialog').count(), 1)
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
})

test('a dialog that the page contains keeps its content, closes three ways and returns the focus', async t => {
  const body = '<button id="from">Open</button><button id="other">Other</button><dialog id="plan" aria-labelledby="plan-title"><h2 id="plan-title" tabindex="-1">Plan</h2><p id="text">Some words to select</p><button data-agentic-dialog-close>Done</button></dialog><dialog id="own" style="border:5px solid red"><button data-agentic-dialog-close>Close</button></dialog>'
  const page = await openTestPage(t, { styles, body, script: `
    import { bindDialog } from '/dialog-shell.js'
    window.closings = 0
    window.plan = bindDialog(document.querySelector('#plan'), { closeOnBackdrop: true, wrapTab: true, size: 'wide', onClose() { window.closings += 1 } })
    window.own = bindDialog(document.querySelector('#own'), { framed: false })
    document.querySelector('#from').onclick = event => window.plan.open({ opener: event.target, focus: document.querySelector('#plan-title') })` })
  page.setDefaultTimeout(4000)
  const dialog = page.getByRole('dialog', { name: 'Plan' }), focused = () => page.evaluate(() => document.activeElement.id), start = () => page.getByRole('button', { name: 'Open' }).click()
  await start()
  assert.deepEqual([await focused(), await page.evaluate(() => document.querySelector('#plan').getBoundingClientRect().width > 900)], ['plan-title', true])
  await page.getByRole('button', { name: 'Done' }).click()
  assert.equal(await dialog.count(), 0)
  await page.waitForFunction(() => document.activeElement.id === 'from')
  await start()
  const box = await dialog.boundingBox()
  await page.mouse.click(box.x + 4, box.y + 4)
  assert.equal(await dialog.count(), 1, 'its own padding is not the backdrop')
  const words = await page.locator('#text').boundingBox()
  await page.mouse.move(words.x + 5, words.y + 5); await page.mouse.down(); await page.mouse.move(2, 2); await page.mouse.up()
  assert.equal(await dialog.count(), 1, 'a drag that ends outside does not close it')
  await page.mouse.click(2, 2)
  assert.equal(await dialog.count(), 0)
  await start()
  assert.deepEqual(await page.evaluate(() => { window.plan.close(); document.querySelector('#other').focus(); return new Promise(done => setTimeout(() => done(document.activeElement.id), 50)) }), 'other', 'a caller that closes can move the focus on')
  await start(); await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Done')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Done', 'Tab stays inside')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.closings === 4)
  await page.evaluate(() => { const from = document.querySelector('#from'); window.plan.open({ opener: from }); from.remove(); window.plan.close() })
  assert.equal(await dialog.count(), 0, 'an opener that is gone is no error')
  assert.deepEqual(await page.evaluate(() => { const own = document.querySelector('#own'); window.own.open(); return [own.className, getComputedStyle(own).borderTopWidth] }), ['', '5px'])
  await page.evaluate(() => { window.own.destroy(); document.querySelector('#own').showModal(); document.querySelector('#own button').click() })
  assert.equal(await page.locator('#own').evaluate(node => node.open), true, 'a released dialog is the page\u2019s again')
})

test('a column edge follows the pointer while a late host sends back older widths', async t => {
  const page = await openTestPage(t, { styles: ['collection-layout.css'], body: '<div id="head" style="position:relative;width:120px;height:32px">Name</div>', script: `
    import { createColumnResizeHandle } from '/collection-layout.js'
    window.seen = { preview: [], commit: [] }
    const edge = window.edge = createColumnResizeHandle(document, { label: 'Resize Name', width: 120, min: 72, max: 300, onCommit: width => window.seen.commit.push(width),
      onPreview(width) { window.seen.preview.push(width); edge.setWidth(120) } })
    document.querySelector('#head').append(edge.element)` })
  const edge = page.getByRole('separator', { name: 'Resize Name' }), box = await edge.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 20, y); await page.mouse.move(x + 50, y)
  assert.equal(await edge.getAttribute('aria-valuenow'), '170')
  await page.mouse.up()
  assert.deepEqual(await page.evaluate(() => window.seen.commit), [170], 'the width under the pointer is the one that is kept')
  assert.equal(await page.evaluate(() => window.edge.setWidth(90)), 90, 'the host sets the width again after the drag')
})

test('a fill drag reports where it ends, Escape stops it, and rows resize like columns', async t => {
  const page = await openTestPage(t, { styles, body: '<div class="agentic-table-frame"><table data-agentic-table-fit="container"><tbody><tr><th scope="row" style="position:relative">1</th><td class="agentic-grid-cell" role="gridcell" aria-selected="true" tabindex="0">A cell with text</td></tr></tbody></table></div><div id="zoom"></div>', script: `
    import { createFillHandle } from '/worksheet.js'
    import { createRowResizeHandle } from '/collection-layout.js'
    import { createZoomControl } from '/zoom-control.js'
    window.log = []
    const note = name => at => window.log.push(at?.x === undefined ? [name, at ?? null] : [name, Math.round(at.x), Math.round(at.y)])
    document.querySelector('td').append(createFillHandle(document, { label: 'Drag to fill', onMove() {}, onCommit: note('fill'), onCancel: note('cancel'), onDouble: note('double') }))
    document.querySelector('th').append(createRowResizeHandle(document, { label: 'Resize row 1', height: 38, onPreview() {}, onCommit: note('row') }).element)
    document.querySelector('#zoom').append(createZoomControl({ onChange: note('zoom') }).element)` })
  const log = () => page.evaluate(() => window.log.splice(0)), handle = await page.locator('.agentic-fill-handle').boundingBox(), from = [handle.x + 3, handle.y + 3]
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(200, 300); await page.mouse.up()
  assert.deepEqual(await log(), [['fill', 200, 300]])
  await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(200, 300); await page.keyboard.press('Escape'); await page.mouse.up()
  assert.deepEqual(await log(), [['cancel', null]])
  const edge = await page.getByRole('separator', { name: 'Resize row 1' }).boundingBox()
  await page.mouse.move(edge.x + 4, edge.y + 2); await page.mouse.down(); await page.mouse.move(edge.x + 4, edge.y + 22); await page.mouse.up()
  await page.getByRole('separator').focus(); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft')
  assert.deepEqual(await log(), [['row', 58], ['row', 54]])
  await page.getByRole('button', { name: 'Zoom in' }).click(); await page.getByRole('button', { name: '110%' }).click(); await page.getByRole('button', { name: '100%' }).click()
  assert.deepEqual(await log(), [['zoom', 110], ['zoom', 100]])
})
