import { isDismissEscape } from './floating-panel.js'
import { createDesignIcon } from './toolbar-icons.js'

/**
 * The host owns the map engine, data, camera and selection.
 * `onDismiss` fires on Escape while the host shows the selection region (`selection.hidden` is false);
 * the host clears the selection and returns focus.
 */
export function createMapPanel(doc, { title, fitLabel, onFit, credit, onDismiss }) {
  const element = doc.createElement('section')
  element.className = 'agentic-panel-card agentic-map-panel'
  element.setAttribute('aria-label', title)

  const header = doc.createElement('header')
  header.className = 'agentic-panel-header'
  const heading = doc.createElement('h2')
  heading.className = 'agentic-panel-title'
  heading.textContent = title
  const fit = doc.createElement('button')
  fit.type = 'button'
  fit.className = 'agentic-toolbar-item'
  fit.append(createDesignIcon('LocateFixed', doc), fitLabel)
  fit.addEventListener('click', onFit)
  header.append(heading, fit)

  const viewport = doc.createElement('div')
  viewport.className = 'agentic-map-viewport'
  const selection = doc.createElement('section')
  selection.className = 'agentic-map-selection'
  selection.hidden = true
  const status = doc.createElement('p')
  status.className = 'agentic-map-status'
  status.setAttribute('role', 'status')
  const attribution = doc.createElement('p')
  attribution.className = 'agentic-map-attribution'
  attribution.append(credit)
  element.append(header, viewport, selection, status, attribution)
  // An open group list handles its own Escape first and stops it, so it never reaches this listener.
  element.addEventListener('keydown', event => {
    if (selection.hidden || !isDismissEscape(event, element)) return
    event.preventDefault()
    event.stopPropagation()
    onDismiss?.()
  })
  return { element, viewport, selection, status, fit }
}

/** Native button for map engines which accept an HTML marker. */
export function createMapMarker(doc, { label, glyph, onSelect }) {
  const button = doc.createElement('button')
  button.type = 'button'
  button.className = 'agentic-map-marker'
  button.title = label
  button.setAttribute('aria-label', label)
  button.setAttribute('aria-pressed', 'false')
  const mark = doc.createElement('span')
  mark.className = 'agentic-map-marker-glyph'
  mark.textContent = glyph
  button.append(mark)
  button.addEventListener('click', onSelect)
  return button
}

let groupSerial = 0

/** Pins that share one screen point. Choosing a member calls onSelect(id); the host owns the members and their camera. */
export function createMapGroupMarker(doc, { label, countLabel, members, onSelect }) {
  if (!Array.isArray(members) || members.length < 2 || typeof onSelect !== 'function') throw new TypeError('Invalid map group marker binding')
  const root = doc.createElement('div')
  root.className = 'agentic-map-group'
  const toggle = doc.createElement('button')
  toggle.type = 'button'
  toggle.className = 'agentic-map-marker agentic-map-marker--group'
  toggle.title = label
  toggle.setAttribute('aria-label', label)
  toggle.setAttribute('aria-expanded', 'false')
  const mark = doc.createElement('span')
  mark.className = 'agentic-map-marker-glyph'
  mark.textContent = countLabel
  toggle.append(mark)
  const list = doc.createElement('ul')
  list.className = 'agentic-map-group-list'
  list.id = 'agentic-map-group-' + (++groupSerial)
  list.hidden = true
  toggle.setAttribute('aria-controls', list.id)
  function setOpen(open, focusToggle = false) {
    list.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (focusToggle) toggle.focus({ preventScroll: true })
  }
  for (const member of members) {
    const item = doc.createElement('li')
    const choice = doc.createElement('button')
    choice.type = 'button'
    choice.textContent = member.label
    choice.addEventListener('click', () => {
      setOpen(false, true)
      onSelect(member.id)
    })
    item.append(choice)
    list.append(item)
  }
  toggle.addEventListener('click', () => setOpen(list.hidden))
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || list.hidden || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    setOpen(false, true)
  })
  root.append(toggle, list)
  return root
}

/** Resolve the palette after the panel stylesheet and host theme have loaded. */
export function readMapPalette(element) {
  const css = element.ownerDocument.defaultView.getComputedStyle(element)
  return Object.fromEntries(['water','land','area','area-muted','boundary','label','halo'].map(role => {
    const color = css.getPropertyValue('--agentic-map-' + role).trim()
    if (!color) throw new Error('Missing map palette color: ' + role)
    return [role, color]
  }))
}
