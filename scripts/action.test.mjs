import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { ACTION_TONES, createActionButton, setActionBusy } from '../site/action.js'
import { openTestPage } from './test-page.mjs'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')

test('an action needs visible words, a known tone and a real callback', () => {
  const doc = {}
  for (const label of [undefined, '', '  ', 7]) assert.throws(() => createActionButton({ label }, doc), TypeError)
  assert.throws(() => createActionButton({ label: 'Save', tone: 'secondary' }, doc), RangeError)
  assert.throws(() => createActionButton({ label: 'Save', type: 'reset' }, doc), RangeError)
  assert.throws(() => createActionButton({ label: 'Save', onAction: 'save' }, doc), TypeError)
  assert.throws(() => setActionBusy({ localName: 'a' }, true), TypeError)
  assert.deepEqual(ACTION_TONES, ['default', 'primary', 'destructive'])
})

test('there is one labelled button, and Graph\'s import name is the same one', () => {
  const sources = ['site', 'packages'].flatMap(folder => readdirSync(new URL(folder, root), { recursive: true }).filter(path => /\.(?:css|js|mjs|tsx?)$/u.test(path)).map(path => `${folder}/${path}`))
  for (const path of sources) assert.doesNotMatch(read(path), /agentic-dialog-action\b/u, path)
  assert.match(read('packages/react-panels/src/DialogShell.tsx'), /export \{ ActionButton as DialogActionButton \} from '\.\/ActionButton'/u)
})

test('an action keeps its size, words and focus while its work runs', async t => {
  const page = await openTestPage(t, { styles: ['action.css', 'dialog-shell.css'], colorScheme: 'light', body: '<main></main>', script: `
    import { createActionButton, setActionBusy } from '/action.js'
    window.presses = 0
    const press = () => { window.presses += 1 }
    const footer = document.createElement('footer')
    footer.className = 'agentic-dialog-shell__footer'
    footer.append(createActionButton({ label: 'Clear draft', tone: 'destructive' }))
    document.querySelector('main').append(createActionButton({ label: 'Save', icon: 'Save', tone: 'primary', onAction: press }), createActionButton({ label: 'Cancel' }), footer)
    window.setActionBusy = setActionBusy` })
  const save = page.getByRole('button', { name: 'Save' }), look = locator => locator.evaluate(node => {
    const { color, backgroundColor } = getComputedStyle(node), { width, height } = node.getBoundingClientRect()
    return { color, backgroundColor, width, height }
  })
  const idle = await look(save), token = name => page.evaluate(variable => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = `var(${variable})`
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  }, name)
  assert.equal(idle.height, 28)
  assert.equal(idle.backgroundColor, await token('--agentic-action-solid'))
  assert.equal(idle.color, await token('--agentic-on-action-solid'))
  assert.equal((await look(page.getByRole('button', { name: 'Clear draft' }))).height, 48)
  const top = name => page.getByRole('button', { name }).evaluate(node => node.getBoundingClientRect().top)
  assert.equal(await top('Save'), await top('Cancel'), 'an icon does not move an inline action')
  await save.hover()
  assert.equal((await look(save)).backgroundColor, await token('--agentic-action-solid-hover'))
  await save.click()
  await save.evaluate(node => window.setActionBusy(node, true))
  assert.equal((await look(save)).width, idle.width)
  assert.equal(await save.getAttribute('aria-busy'), 'true')
  assert.equal(await save.evaluate(node => node === document.activeElement), true)
  await save.click({ force: true })
  await save.press('Enter')
  assert.equal(await page.evaluate(() => window.presses), 1)
  const ring = () => save.evaluate(node => getComputedStyle(node, '::before').animationName)
  assert.equal(await ring(), 'agentic-busy')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await ring(), 'none')
  await save.evaluate(node => window.setActionBusy(node, false))
  assert.equal(await save.getAttribute('aria-disabled'), null)
  await save.press('Enter')
  assert.equal(await page.evaluate(() => window.presses), 2)
})
