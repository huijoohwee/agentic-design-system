import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createMapGroupMarker } from '../site/map-panel.js'

class ElementMock {
  constructor(localName) {
    this.localName = localName
    this.attributes = new Map()
    this.children = []
    this.listeners = new Map()
    this.parent = null
    this.hidden = false
    this.textContent = ''
    this.className = ''
    this.focused = false
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)) }
  getAttribute(name) { return this.attributes.get(name) ?? null }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child) } }
  addEventListener(type, listener) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]) }
  focus() { this.focused = true }
  // Bubbles like the DOM: a keydown on a member reaches the group root unless stopped.
  dispatch(type, init = {}) {
    const event = { type, ...init, defaultPrevented: false, propagationStopped: false,
      preventDefault() { this.defaultPrevented = true }, stopPropagation() { this.propagationStopped = true } }
    for (let node = this; node && !event.propagationStopped; node = node.parent) {
      for (const listener of node.listeners.get(type) ?? []) listener(event)
    }
    return event
  }
  click() { return this.dispatch('click') }
}

const doc = { createElement: name => new ElementMock(name) }
const members = [{ id: 'a', label: 'Cafe A' }, { id: 'b', label: 'Bakery B' }]

function group(overrides = {}) {
  const onSelect = overrides.onSelect ?? (() => {})
  const root = createMapGroupMarker(doc, { label: '2 businesses here', countLabel: '2', members, onSelect, ...overrides })
  const [toggle, list] = root.children
  return { root, toggle, list, onSelect }
}

test('group marker rejects fewer than two members or a missing handler', () => {
  assert.throws(() => createMapGroupMarker(doc, { label: 'x', countLabel: '1', members: [members[0]], onSelect() {} }), TypeError)
  assert.throws(() => createMapGroupMarker(doc, { label: 'x', countLabel: '2', members, onSelect: null }), TypeError)
})

test('group toggle is a named button that starts collapsed and controls its list', () => {
  const { root, toggle, list } = group()
  assert.equal(root.className, 'agentic-map-group')
  assert.equal(toggle.getAttribute('aria-label'), '2 businesses here')
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(toggle.getAttribute('aria-controls'), list.id)
  assert.equal(list.hidden, true)
  assert.equal(toggle.children[0].textContent, '2')
})

test('group toggle expands and collapses the member list', () => {
  const { toggle, list } = group()
  toggle.click()
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  assert.equal(list.hidden, false)
  toggle.click()
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(list.hidden, true)
})

test('choosing a member calls onSelect with its id, closes the list and returns focus to the toggle', () => {
  const picked = []
  const { toggle, list } = group({ onSelect: id => picked.push(id) })
  toggle.click()
  list.children[1].children[0].click()
  assert.deepEqual(picked, ['b'])
  assert.equal(list.hidden, true)
  assert.equal(toggle.focused, true)
})

test('Escape closes an open group, returns focus to the toggle and stops the event', () => {
  const { toggle, list } = group()
  toggle.click()
  const event = list.children[0].children[0].dispatch('keydown', { key: 'Escape' })
  assert.equal(list.hidden, true)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(toggle.focused, true)
  assert.equal(event.defaultPrevented, true)
  assert.equal(event.propagationStopped, true)
})

test('Escape on a closed group passes through to the enclosing panel', () => {
  const { toggle } = group()
  const event = toggle.dispatch('keydown', { key: 'Escape' })
  assert.equal(event.defaultPrevented, false)
  assert.equal(event.propagationStopped, false)
})

test('group and sheet CSS keep 48px touch targets and the three sheet positions', () => {
  const mapCss = readFileSync(new URL('../site/map-panel.css', import.meta.url), 'utf8')
  const floatingCss = readFileSync(new URL('../site/floating-panel.css', import.meta.url), 'utf8')
  assert.match(mapCss, /\.agentic-map-marker--group \{ min-inline-size: 48px; min-block-size: 48px; \}/u)
  assert.match(mapCss, /\.agentic-map-group-list button \{[^}]*min-block-size: 48px;/u)
  assert.match(floatingCss, /@media \(max-width: 768px\) \{[\s\S]*data-agentic-sheet-position="collapsed"\]/u)
  for (const position of ['collapsed', 'half', 'full']) {
    assert.match(floatingCss, new RegExp(`\\.agentic-panel-bottom-dock\\[data-agentic-sheet-position="${position}"\\]`, 'u'))
  }
})
