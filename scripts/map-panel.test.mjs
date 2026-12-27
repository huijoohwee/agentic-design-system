import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createComparisonTray } from '../site/collection-layout.js'
import {
  createMapGroupMarker,
  createMapMarker,
  createMapPanel,
  createMapRouteCallout,
  createMapRouteList,
  setMapMarkerBadge,
  setMapMarkerPreview,
} from '../site/map-panel.js'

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
  removeAttribute(name) { this.attributes.delete(name) }
  append(...children) {
    for (const child of children) {
      if (typeof child === 'object') child.parent = this
      this.children.push(child)
    }
  }
  addEventListener(type, listener) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]) }
  focus() { this.focused = true }
  // Bubbles like the DOM: a keydown on a member reaches the group root unless stopped.
  dispatch(type, init = {}) {
    const path = []
    for (let node = this; node; node = node.parent) path.push(node)
    const event = { type, ...init, defaultPrevented: init.defaultPrevented ?? false, propagationStopped: false,
      composedPath: () => path,
      preventDefault() { this.defaultPrevented = true }, stopPropagation() { this.propagationStopped = true } }
    for (let node = this; node && !event.propagationStopped; node = node.parent) {
      for (const listener of node.listeners.get(type) ?? []) listener(event)
    }
    return event
  }
  click() { return this.dispatch('click') }
}

const doc = { createElement: name => new ElementMock(name), createElementNS: (_namespace, name) => new ElementMock(name) }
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
  assert.match(mapCss, /\.agentic-map-marker--group \{ min-inline-size: var\(--agentic-control-height-touch\); min-block-size: var\(--agentic-control-height-touch\); \}/u)
  assert.match(mapCss, /\.agentic-map-group-list button \{[^}]*min-block-size: var\(--agentic-control-height-touch\);/u)
  const shared = JSON.parse(readFileSync(new URL('../site/tokens/shared-ui-profile.json', import.meta.url), 'utf8'))
  assert.equal(shared.tokens.find(token => token.cssVar === '--agentic-control-height-touch').value, '48px')
  assert.match(floatingCss, /@media \(max-width: 768px\) \{[\s\S]*data-agentic-sheet-position="collapsed"\]/u)
  for (const position of ['collapsed', 'half', 'full']) {
    assert.match(floatingCss, new RegExp(`\\.agentic-panel-bottom-dock\\[data-agentic-sheet-position="${position}"\\]`, 'u'))
  }
})

function panel(onDismiss) {
  const { element, selection } = createMapPanel(doc, { title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit', onDismiss })
  return { element, selection }
}

test('Escape on a shown selection calls onDismiss once and stops the event', () => {
  const calls = []
  const { element, selection } = panel(() => calls.push('dismiss'))
  selection.hidden = false
  const event = element.dispatch('keydown', { key: 'Escape' })
  assert.deepEqual(calls, ['dismiss'])
  assert.equal(event.defaultPrevented, true)
  assert.equal(event.propagationStopped, true)
})

test('map markers, grouped pins, selection panels and route summaries expose named targets', () => {
  const marker = createMapMarker(doc, { label: 'Select Cafe A', glyph: 'C', selectionTarget: 'map.poi.cafe-a', onSelect() {} })
  assert.equal(marker.getAttribute('data-selection-target'), 'map.poi.cafe-a')
  const { toggle } = group({ selectionTarget: 'map.poi-group.central' })
  assert.equal(toggle.getAttribute('data-selection-target'), 'map.poi-group.central')

  const mapPanel = createMapPanel(doc, {
    title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit', selectionTarget: 'map.selection',
  })
  assert.equal(mapPanel.selection.getAttribute('aria-label'), 'Map selection')
  assert.equal(mapPanel.selection.getAttribute('data-selection-target'), 'map.selection')
  assert.throws(() => createMapMarker(doc, { label: 'Invalid', glyph: '?', selectionTarget: 'Bad target', onSelect() {} }), TypeError)

  const route = createMapRouteCallout(doc, { label: 'Walking route', selectionTarget: 'map.edge.active' })
  assert.equal(route.element.localName, 'section')
  assert.equal(route.element.getAttribute('role'), 'region')
  assert.equal(route.element.getAttribute('data-selection-target'), 'map.edge.active')
  route.setText('400 m · 5 min walk')
  assert.equal(route.status.getAttribute('role'), 'status')
  assert.equal(route.status.textContent, '400 m · 5 min walk')
})

test('Escape does nothing while the selection is hidden', () => {
  const calls = []
  const { element } = panel(() => calls.push('dismiss'))
  const event = element.dispatch('keydown', { key: 'Escape' })
  assert.deepEqual(calls, [])
  assert.equal(event.defaultPrevented, false)
})

test('Escape during IME composition, after another handler, or for another key does not dismiss', () => {
  const calls = []
  const { element, selection } = panel(() => calls.push('dismiss'))
  selection.hidden = false
  element.dispatch('keydown', { key: 'Escape', isComposing: true })
  element.dispatch('keydown', { key: 'Escape', defaultPrevented: true })
  element.dispatch('keydown', { key: 'Enter' })
  assert.deepEqual(calls, [])
})

test('an open group list takes Escape first and the selection stays', () => {
  const calls = []
  const { element, selection } = panel(() => calls.push('dismiss'))
  selection.hidden = false
  const root = createMapGroupMarker(doc, { label: '2 businesses here', countLabel: '2', members, onSelect() {} })
  element.append(root)
  const [toggle, list] = root.children
  toggle.click()
  list.children[0].children[0].dispatch('keydown', { key: 'Escape' })
  assert.deepEqual(calls, [])
  assert.equal(list.hidden, true)
  toggle.dispatch('keydown', { key: 'Escape' })
  assert.deepEqual(calls, ['dismiss'])
})

test('Escape without an onDismiss option does not throw', () => {
  const { element, selection } = panel()
  selection.hidden = false
  assert.doesNotThrow(() => element.dispatch('keydown', { key: 'Escape' }))
})

test('engine zoom buttons reach the touch size under the shared profile query and outrank MapLibre', () => {
  const css = readFileSync(new URL('../site/map-panel.css', import.meta.url), 'utf8')
  assert.match(css, /@media \(pointer: coarse\), \(max-width: 768px\) \{\s*\.agentic-map-panel \.maplibregl-ctrl-group button \{\s*width: var\(--agentic-control-height-touch\); height: var\(--agentic-control-height-touch\);/u)
})

test('createMapPanel supports an optional header toggle and setExpanded helper', () => {
  const plain = createMapPanel(doc, { title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit' })
  assert.equal(plain.toggle, null)
  assert.equal(plain.expanded, false)

  assert.throws(() => createMapPanel(doc, { title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit', toggleLabel: 'Full map' }), TypeError)
  assert.throws(() => createMapPanel(doc, { title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit', onToggle() {} }), TypeError)

  const states = []
  const controlled = createMapPanel(doc, {
    title: 'Map', fitLabel: 'Fit', onFit() {}, credit: 'Credit',
    toggleLabel: 'Full map', expandedLabel: 'Show list', onToggle: next => states.push(next),
  })
  assert.equal(controlled.toggle.className, 'agentic-toolbar-item')
  assert.equal(controlled.toggle.getAttribute('aria-pressed'), 'false')
  assert.equal(controlled.toggle.children[1], 'Full map')

  controlled.toggle.click()
  assert.equal(controlled.expanded, true)
  assert.equal(controlled.toggle.getAttribute('aria-pressed'), 'true')
  assert.equal(controlled.element.getAttribute('data-agentic-map-expanded'), 'true')
  assert.equal(controlled.toggle.children[1], 'Show list')
  assert.deepEqual(states, [true])

  controlled.setExpanded(false)
  assert.equal(controlled.expanded, false)
  assert.equal(controlled.toggle.getAttribute('aria-pressed'), 'false')
  assert.equal(controlled.element.getAttribute('data-agentic-map-expanded'), null)
  assert.equal(controlled.toggle.children[1], 'Full map')
  assert.deepEqual(states, [true])
})

test('group marker onActivate can intercept closed-group activation for zoom separation', () => {
  assert.throws(() => createMapGroupMarker(doc, { label: 'x', countLabel: '2', members, onSelect() {}, onActivate: 'bad' }), TypeError)

  let separate = true
  let calls = 0
  const { toggle, list } = group({ onActivate: () => { calls += 1; return separate } })
  toggle.click()
  assert.equal(calls, 1)
  assert.equal(list.hidden, true)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')

  separate = false
  toggle.click()
  assert.equal(calls, 2)
  assert.equal(list.hidden, false)
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')

  toggle.click()
  assert.equal(calls, 2)
  assert.equal(list.hidden, true)
})

test('setMapMarkerPreview toggles data-agentic-preview non-destructively on pins and groups', () => {
  const pin = createMapMarker(doc, { label: 'Select Cafe A', glyph: 'C', onSelect() {} })
  pin.setAttribute('aria-pressed', 'true')
  setMapMarkerPreview(pin, true)
  assert.equal(pin.getAttribute('data-agentic-preview'), 'true')
  assert.equal(pin.getAttribute('aria-pressed'), 'true')
  setMapMarkerPreview(pin, false)
  assert.equal(pin.getAttribute('data-agentic-preview'), null)
  assert.equal(pin.getAttribute('aria-pressed'), 'true')

  const { root, toggle } = group()
  setMapMarkerPreview(root, true)
  assert.equal(toggle.getAttribute('data-agentic-preview'), 'true')
  setMapMarkerPreview(root, false)
  assert.equal(toggle.getAttribute('data-agentic-preview'), null)

  const css = readFileSync(new URL('../site/map-panel.css', import.meta.url), 'utf8')
  assert.match(css, /\[data-agentic-preview="true"\]/u)
  assert.match(css, /\.agentic-map-actions > \[hidden\] \{ display: none; \}/u)
})

test('createMapMarker badge option and setMapMarkerBadge manage compact pill marker labels', () => {
  const plain = createMapMarker(doc, { label: 'Select Cafe A', glyph: 'C', onSelect() {} })
  assert.equal(plain.getAttribute('data-agentic-badge'), null)
  assert.equal(plain.children.length, 1)

  const badged = createMapMarker(doc, { label: 'Select Cafe A', glyph: 'C', badge: '  Cafe A  ', onSelect() {} })
  assert.equal(badged.getAttribute('data-agentic-badge'), 'Cafe A')
  assert.equal(badged.children.length, 2)
  assert.equal(badged.children[1].className, 'agentic-map-marker-badge')
  assert.equal(badged.children[1].textContent, 'Cafe A')

  setMapMarkerBadge(badged, 'Roastery')
  assert.equal(badged.getAttribute('data-agentic-badge'), 'Roastery')
  assert.equal(badged.children.length, 2)
  assert.equal(badged.children[1].textContent, 'Roastery')

  setMapMarkerBadge(badged, '   ')
  assert.equal(badged.getAttribute('data-agentic-badge'), null)
  assert.equal(badged.children.length, 1)

  assert.throws(() => setMapMarkerBadge(badged, 42), TypeError)
  const css = readFileSync(new URL('../site/map-panel.css', import.meta.url), 'utf8')
  assert.match(css, /\.agentic-map-marker\[data-agentic-badge\]/u)
  assert.match(css, /\.agentic-map-marker-badge/u)
})

test('createMapRouteCallout manages accessible status text and pointer-safe viewport overlay', () => {
  assert.throws(() => createMapRouteCallout(doc, { label: '' }), TypeError)
  const callout = createMapRouteCallout(doc, { label: 'Walking route summary' })
  assert.equal(callout.element.className, 'agentic-map-route-callout')
  assert.equal(callout.element.getAttribute('role'), 'region')
  assert.equal(callout.element.getAttribute('aria-label'), 'Walking route summary')
  assert.equal(callout.element.hidden, true)

  assert.equal(callout.setText('  620 m · 8 min walk  '), '620 m · 8 min walk')
  assert.equal(callout.status.textContent, '620 m · 8 min walk')
  assert.equal(callout.element.hidden, false)

  callout.clear()
  assert.equal(callout.status.textContent, '')
  assert.equal(callout.element.hidden, true)
  assert.throws(() => callout.setText(123), TypeError)

  const css = readFileSync(new URL('../site/map-panel.css', import.meta.url), 'utf8')
  assert.match(css, /\.agentic-map-route-callout \{[\s\S]*?pointer-events: none;/u)
})

test('createComparisonTray manages bounded comparison items, expanded state, and inspector drawer tokens', () => {
  assert.throws(() => createComparisonTray(doc, { label: '' }), TypeError)
  assert.throws(() => createComparisonTray(doc, { onCompare: 'bad' }), TypeError)

  const events = []
  const tray = createComparisonTray(doc, {
    label: 'Compare selections',
    compareLabel: 'Compare side by side',
    clearLabel: 'Clear comparison',
    onCompare: expanded => events.push(['compare', expanded]),
    onClear: () => events.push(['clear']),
  })
  assert.equal(tray.element.className, 'agentic-comparison-tray')
  assert.equal(tray.element.getAttribute('aria-label'), 'Compare selections')
  assert.equal(tray.element.hidden, true)
  assert.equal(tray.status.getAttribute('role'), 'status')
  assert.equal(tray.items.getAttribute('role'), 'list')
  assert.equal(tray.compareButton.getAttribute('aria-expanded'), 'false')

  tray.compareButton.click()
  assert.equal(tray.compareButton.getAttribute('aria-expanded'), 'true')
  assert.equal(tray.element.getAttribute('data-agentic-expanded'), 'true')
  assert.deepEqual(events, [['compare', true]])

  tray.setExpanded(false)
  assert.equal(tray.compareButton.getAttribute('aria-expanded'), 'false')
  assert.equal(tray.element.getAttribute('data-agentic-expanded'), null)

  tray.setExpanded(true)
  tray.clearButton.click()
  assert.equal(tray.compareButton.getAttribute('aria-expanded'), 'false')
  assert.equal(tray.element.getAttribute('data-agentic-expanded'), null)
  assert.deepEqual(events, [['compare', true], ['clear']])
  assert.throws(() => tray.setExpanded('yes'), TypeError)

  const css = readFileSync(new URL('../site/collection-layout.css', import.meta.url), 'utf8')
  assert.match(css, /\.agentic-comparison-tray,\s*\.agentic-inspector-drawer/u)
  assert.match(css, /var\(--agentic-control-height-touch\)/u)
})

test('route list states the basis of every journey and toggles one selection', () => {
  const picked = []
  const list = createMapRouteList(doc, { label: 'Journeys from Cafe A', emptyText: 'No street data here.', onSelect: id => picked.push(id) })
  const [empty, rows] = list.element.children
  assert.equal(empty.hidden, false)
  assert.equal(rows.hidden, true)
  const routes = [
    { id: 'a', label: 'North Station', detail: '9 min · 720 m', basisLabel: 'Street route', estimated: false, selectionTarget: 'map.route.a' },
    { id: 'b', label: 'Market', detail: '~4 min · 300 m', basisLabel: 'Straight-line estimate', estimated: true },
  ]
  list.setRoutes(routes)
  const buttons = rows.children.map(item => item.children[0])
  assert.equal(empty.hidden, true)
  assert.deepEqual(buttons.map(button => button.children[2].textContent), ['Street route', 'Straight-line estimate'])
  assert.deepEqual(buttons.map(button => button.getAttribute('data-agentic-route-basis')), ['network', 'estimate'])
  assert.equal(buttons[0].getAttribute('data-selection-target'), 'map.route.a')
  buttons[1].click()
  assert.deepEqual(buttons.map(button => button.getAttribute('aria-pressed')), ['false', 'true'])
  list.setRoutes([routes[1]])
  assert.equal(list.selected, 'b')
  list.setRoutes([routes[0]])
  assert.equal(list.selected, null)
  rows.children[0].children[0].click()
  rows.children[0].children[0].click()
  assert.deepEqual(picked, ['b', 'a', null])
})

test('route list rejects unnamed, duplicate and unlabelled journeys without changing the list', () => {
  const list = createMapRouteList(doc, { label: 'Journeys', emptyText: 'None', onSelect() {} })
  const route = { id: 'a', label: 'A', detail: '1 min', basisLabel: 'Street route', estimated: false }
  list.setRoutes([route])
  for (const bad of [null, [route, route], [{ ...route, basisLabel: '' }], [{ ...route, estimated: undefined }], [{ ...route, label: ' ' }]]) {
    assert.throws(() => list.setRoutes(bad), TypeError)
  }
  assert.equal(list.element.children[1].children.length, 1)
  assert.throws(() => list.setSelected('missing'), TypeError)
  assert.throws(() => createMapRouteList(doc, { label: 'Journeys', emptyText: 'None' }), TypeError)
})
