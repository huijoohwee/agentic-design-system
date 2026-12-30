import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createField, createSwitch, FIELD } from '../site/field.js'
import { openTestPage } from './test-page.mjs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('a field needs a visible label and one real control', () => {
  const control = { nodeType: 1, ownerDocument: { createElement() {} } }
  for (const label of [undefined, '', ' ']) assert.throws(() => createField({ label, control }), TypeError)
  assert.throws(() => createField({ label: 'Name' }), TypeError)
  assert.throws(() => createField({ label: 'Name', control, format: '%' }), TypeError)
  assert.throws(() => createSwitch({ onChange: true }, {}), TypeError)
})

test('the native and React fields render the same named parts', () => {
  const css = read('site/field.css'), adapter = read('packages/react-field/src/index.tsx')
  for (const [part, name] of Object.entries(FIELD)) {
    assert.match(css, new RegExp(`\\.${name}(?![\\w-])`, 'u'), name)
    assert.match(adapter, new RegExp(`FIELD\\.${part}\\b`, 'u'), part)
  }
  assert.doesNotMatch(adapter, /["'`]agentic-field/u)
})

test('a field joins its label, hint and error to the control, and shows native messages in place', async t => {
  const page = await openTestPage(t, { styles: ['field.css'], body: '<form></form>', script: `
    import { createField } from '/field.js'
    const input = (type, properties) => Object.assign(document.createElement('input'), { type, ...properties })
    const name = createField({ label: 'Project name', note: 'Required', hint: 'People see this.', control: input('text', { required: true, id: 'project' }) })
    const email = createField({ label: 'Email', control: input('email', { value: 'nobody' }) })
    const plan = document.createElement('fieldset')
    plan.className = 'agentic-checkbox-group'
    for (const value of ['Free', 'Team']) {
      const label = document.createElement('label')
      label.append(input('radio', { name: 'plan', value, required: true }), value)
      plan.append(label)
    }
    const send = Object.assign(document.createElement('button'), { textContent: 'Send' })
    document.querySelector('form').append(name.element, email.element, createField({ label: 'Plan', control: plan }).element, send)
    window.email = email` })
  const name = page.getByRole('textbox', { name: 'Project name Required' }), email = page.getByRole('textbox', { name: 'Email' })
  const described = locator => locator.evaluate(node => (node.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map(id => document.getElementById(id).textContent))
  const border = locator => locator.evaluate(node => getComputedStyle(node).borderTopColor)
  assert.deepEqual(await described(name), ['People see this.'])
  assert.deepEqual(await described(email), [])
  const calm = await border(email)

  await page.getByRole('button', { name: 'Send' }).click()
  const refused = await name.evaluate(node => node.validationMessage)
  assert.ok(refused)
  assert.deepEqual(await described(name), [refused, 'People see this.'])
  assert.equal(await name.getAttribute('aria-invalid'), 'true')
  assert.equal(await name.evaluate(node => node === document.activeElement), true, 'focus goes to the first refused field')
  assert.equal(await page.getByRole('group', { name: 'Plan' }).getAttribute('aria-invalid'), 'true')
  assert.notEqual(await border(email), calm)
  // The outline stays the refused color while someone corrects the value.
  assert.equal(await border(name), await name.evaluate(node => getComputedStyle(node).outlineColor))
  assert.equal(await border(name), await border(email))

  await name.fill('Brief')
  assert.deepEqual(await described(name), ['People see this.'])
  assert.equal(await name.getAttribute('aria-invalid'), null)
  await page.getByRole('radio', { name: 'Team' }).check()
  assert.equal(await page.getByRole('group', { name: 'Plan' }).getAttribute('aria-invalid'), null)

  // A message the host sets is the host's to clear, for example after a server answers.
  await page.evaluate(() => window.email.setError('That address is already in use.'))
  await email.fill('person@example.com')
  assert.deepEqual(await described(email), ['That address is already in use.'])
  await page.evaluate(() => window.email.setError(null))
  await name.focus()
  assert.equal(await border(email), calm)
})

test('a submission leads to the first refused value, and a check by the host disturbs nobody', async t => {
  const page = await openTestPage(t, { styles: ['field.css'], body: '<form></form><button id="save" type="button">Save</button>', script: `
    import { createField } from '/field.js'
    import { enhanceSelect } from '/native-select.js'
    const form = document.querySelector('form'), select = Object.assign(document.createElement('select'), { required: true })
    const field = (label, control) => createField({ label, control }).element
    select.append(new Option('Choose a view', ''), new Option('Table'))
    form.append(field('Name', Object.assign(document.createElement('input'), { required: true })), field('View', select),
      field('Note', document.createElement('input')), Object.assign(document.createElement('button'), { textContent: 'Send' }))
    enhanceSelect(select)
    form.addEventListener('input', () => form.checkValidity())
    document.querySelector('#save').addEventListener('click', () => form.requestSubmit())` })
  const name = page.getByRole('textbox', { name: 'Name' }), note = page.getByRole('textbox', { name: 'Note' }), errors = page.getByRole('alert')
  const focused = locator => locator.evaluate(node => node === document.activeElement)
  await note.pressSequentially('hi')
  assert.equal(await note.inputValue(), 'hi', 'nobody loses the focus while typing')
  assert.equal(await errors.count(), 0)
  await note.press('Enter')
  assert.equal(await focused(name), true, 'a later dropdown does not take the focus from the first refused field')
  assert.equal(await errors.count(), 2)
  await name.fill('Brief')
  await page.locator('#save').click()
  // The browser has nowhere to show its own message for the select behind a dropdown.
  assert.equal(await focused(page.getByRole('button', { name: 'View' })), true, 'a dropdown also answers a submission by a script')
})

test('a reset shows the first values again and drops the messages about the old ones', async t => {
  const page = await openTestPage(t, { styles: ['field.css'], body: '<form></form>', script: `
    import { createField } from '/field.js'
    import { enhanceSelect } from '/native-select.js'
    const form = document.querySelector('form'), select = document.createElement('select')
    const input = properties => Object.assign(document.createElement('input'), properties)
    const field = (label, control, format) => createField({ label, control, format }).element
    select.append(new Option('Table'), new Option('Board'))
    form.append(field('Level', input({ type: 'range', defaultValue: 50 }), value => value + '%'), field('View', select), field('Name', input({ required: true })),
      Object.assign(document.createElement('button'), { textContent: 'Send' }), Object.assign(document.createElement('button'), { type: 'reset', textContent: 'Start again' }))
    enhanceSelect(select)` })
  const view = page.getByRole('button', { name: 'View' }), shown = async () => [await page.locator('output').textContent(), await view.textContent(), await page.getByRole('alert').count()]
  await page.getByRole('slider', { name: 'Level' }).press('ArrowRight')
  await view.click()
  await page.getByRole('menuitemradio', { name: 'Board' }).click()
  await page.getByRole('button', { name: 'Send' }).click()
  assert.deepEqual(await shown(), ['51%', 'Board', 1])
  await page.getByRole('button', { name: 'Start again' }).click()
  await page.waitForFunction(() => document.querySelector('output').textContent === '50%')
  assert.deepEqual(await shown(), ['50%', 'Table', 0])
})

test('a hidden form value stays hidden inside a field', async t => {
  // The React dropdown keeps a required value in an input beside its trigger.
  const page = await openTestPage(t, { styles: ['field.css'],
    body: '<main class="agentic-form-controls"><div class="agentic-field"><input class="agentic-visually-hidden" aria-label="Form value" required></div></main>' })
  const { width, height } = await page.getByRole('textbox', { name: 'Form value' }).evaluate(node => node.getBoundingClientRect().toJSON())
  assert.deepEqual([width, height], [1, 1])
})

test('a slider and a progress bar show their value once, beside the label', async t => {
  const page = await openTestPage(t, { styles: ['field.css', 'feedback.css'], body: '<main></main>', script: `
    import { createField } from '/field.js'
    const range = Object.assign(document.createElement('input'), { type: 'range', max: 10, value: 4 })
    const bar = Object.assign(document.createElement('progress'), { max: 4, value: 1, className: 'agentic-progress' })
    const waiting = document.createElement('progress')
    document.querySelector('main').append(createField({ label: 'Rating', control: range, format: value => value + ' of 10' }).element,
      createField({ label: 'Upload', control: bar }).element, createField({ label: 'Scan', control: waiting }).element)` })
  const slider = page.getByRole('slider', { name: 'Rating' }), values = () => page.locator('output').allTextContents()
  assert.deepEqual(await values(), ['4 of 10', '25%', ''])
  await slider.press('ArrowRight')
  assert.deepEqual(await values(), ['5 of 10', '25%', ''])
  assert.equal(await slider.getAttribute('aria-valuetext'), '5 of 10')
  assert.deepEqual(await page.locator('output').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-live'))), ['off', 'off', 'off'])
  assert.equal(await slider.evaluate(node => node.getBoundingClientRect().height), 28)
  assert.equal(await page.getByRole('progressbar', { name: 'Upload' }).evaluate(node => node.getBoundingClientRect().height), 8)
})

test('a switch is a native checkbox with a full-height target that follows the reading direction', async t => {
  const body = '<main class="agentic-form-controls"></main><main class="agentic-form-controls" dir="rtl"></main><fieldset class="agentic-checkbox-group"><label>Grouped</label></fieldset>'
  const script = `
    import { createField, createSwitch } from '/field.js'
    window.changes = []
    for (const host of document.querySelectorAll('main')) host.append(createField({ label: 'Autosave', control: createSwitch({ onChange: on => window.changes.push(on) }) }).element)
    document.querySelector('fieldset > label').prepend(createSwitch())`
  const page = await openTestPage(t, { styles: ['field.css'], body, script, reducedMotion: 'reduce' })
  const control = page.getByRole('switch', { name: 'Autosave' }).first(), mirrored = page.getByRole('switch', { name: 'Autosave' }).last()
  assert.equal(await control.isChecked(), false)
  await control.press(' ')
  await page.getByText('Autosave').last().click()
  assert.deepEqual(await page.evaluate(() => window.changes), [true, true])
  // Press just above the drawn switch: the target is as tall as any other control.
  const box = await control.boundingBox()
  assert.equal(box.height, 20)
  const grouped = await page.getByRole('switch', { name: 'Grouped' }).boundingBox()
  assert.deepEqual([grouped.width, grouped.height], [box.width, box.height], 'a choice group does not squeeze a switch')
  await page.mouse.click(box.x + box.width / 2, box.y - 3)
  assert.equal(await control.isChecked(), false)
  await control.press(' ')
  const thumb = locator => locator.evaluate(node => getComputedStyle(node, '::before').marginInlineStart)
  assert.deepEqual([await thumb(control), await thumb(mirrored)], ['16px', '16px'])
  assert.equal(await mirrored.evaluate(node => getComputedStyle(node).direction), 'rtl')
})

test('a shared dropdown shows the error of its select, and drops it with the select', async t => {
  const page = await openTestPage(t, { styles: ['field.css'], body: '<form></form>', script: `
    import { createField } from '/field.js'
    import { enhanceSelect } from '/native-select.js'
    const select = document.createElement('select')
    select.required = true
    select.append(new Option('Choose a view', ''), new Option('Table'))
    window.view = createField({ label: 'View', control: select })
    document.querySelector('form').append(window.view.element, Object.assign(document.createElement('button'), { textContent: 'Send' }))
    enhanceSelect(select)` })
  const trigger = page.getByRole('button', { name: 'View' }), error = page.getByRole('alert')
  assert.equal(await trigger.getAttribute('aria-invalid'), null)
  await page.getByRole('button', { name: 'Send' }).click()
  await page.waitForFunction(() => document.querySelector('.agentic-select-trigger').getAttribute('aria-invalid') === 'true')
  assert.equal(await trigger.evaluate(node => node === document.activeElement), true)
  assert.ok(await error.textContent())
  assert.match(await trigger.getAttribute('aria-describedby'), /-error$/u)
  await trigger.press('Enter')
  await page.getByRole('menuitemradio', { name: 'Table' }).click()
  assert.equal(await trigger.getAttribute('aria-invalid'), null)
  assert.equal(await error.count(), 0)
  await page.evaluate(() => window.view.setError('This view was removed.'))
  await page.waitForFunction(() => document.querySelector('.agentic-select-trigger').getAttribute('aria-invalid') === 'true')
  await page.evaluate(() => window.view.setError(null))
  await page.waitForFunction(() => !document.querySelector('.agentic-select-trigger').hasAttribute('aria-invalid'))
})
