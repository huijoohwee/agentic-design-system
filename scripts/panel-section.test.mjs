import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { validateSharedUiProfile } from './design-system-icon-profile.mjs'
import { PANEL_SECTION, panelHeadingFontSizePx, recoverSectionFocus, isSectionGroupCollapsed, updateSectionGroup,
  installPanelSections, setPanelSectionExpanded } from '../site/panel-section.js'

function fixture() {
  const doc = { activeElement: null }, listeners = new Map(), sections = []
  let observations = 0, disconnects = 0, refresh
  doc.defaultView = { MutationObserver: class {
    constructor(callback) { refresh = callback }
    observe() { observations++ }
    disconnect() { disconnects++ }
  } }
  const root = { ownerDocument: doc, contains: node => node === group || sections.includes(node) || node === button,
    querySelectorAll: () => sections, addEventListener: (key, fn) => listeners.set(key, fn),
    removeEventListener: (key, fn) => { if (listeners.get(key) === fn) listeners.delete(key) } }
  const group = { querySelectorAll: () => sections }
  const button = { dataset: { agenticSectionsAction: 'toggle' }, getAttribute: () => 'group', closest() { return this } }
  doc.getElementById = id => id === 'group' ? group : null
  const makeSection = () => {
    const input = { value: 'retained' }, summary = { dataset: {}, classList: { add() {} }, contains: node => node === summary,
      focus: options => { assert.deepEqual(options, { preventScroll: true }); doc.activeElement = summary } }
    const section = { localName: 'details', open: true, dataset: {}, ownerDocument: doc,
      classList: { add: name => { assert.equal(name, PANEL_SECTION.section) } },
      matches: () => true, contains: node => [input, summary].includes(node), querySelector: () => summary }
    sections.push(section)
    return { section, summary, input }
  }
  return { root, doc, makeSection, button, listeners, refresh: () => refresh(),
    counters: () => ({ observations, disconnects }) }
}

test('group updates retain identity for unchanged state and do not mutate owner state', () => {
  const first = new Set(['a'])
  assert.equal(updateSectionGroup(first, 'a', true), first)
  const next = updateSectionGroup(first, 'b', true)
  assert.deepEqual([...first], ['a']); assert.deepEqual([...next], ['a', 'b'])
  assert.equal(isSectionGroupCollapsed([], first), false)
  assert.equal(isSectionGroupCollapsed(['a'], first), true)
  assert.equal(isSectionGroupCollapsed(['a', 'b'], first), false)
  assert.equal(PANEL_SECTION.defaultCollapsed, true)
  assert.equal(PANEL_SECTION.content, 'agentic-panel-section-content')
  assert.equal(PANEL_SECTION.description, 'agentic-panel-section-description')
  assert(Object.isFrozen(PANEL_SECTION))
})

test('native installation is idempotent, follows inserted sections and fully disposes listeners', () => {
  const f = fixture(), a = f.makeSection()
  const dispose = installPanelSections(f.root)
  assert.equal(installPanelSections(f.root), dispose)
  assert.equal(a.summary.dataset.agenticSticky, 'true')
  const b = f.makeSection(); b.section.dataset.agenticSticky = 'false'; f.refresh()
  assert.equal(b.summary.dataset.agenticSticky, 'false')
  f.doc.activeElement = a.input
  f.listeners.get('click')({ target: f.button })
  assert.equal(a.section.open, false); assert.equal(b.section.open, false)
  assert.equal(f.doc.activeElement, a.summary); assert.equal(a.input.value, 'retained')
  f.listeners.get('click')({ target: f.button })
  assert.equal(a.section.open, true); assert.equal(b.section.open, true)
  f.doc.activeElement = b.input; b.section.open = false
  f.listeners.get('toggle')({ target: b.section })
  assert.equal(f.doc.activeElement, b.summary)
  dispose(); dispose()
  assert.equal(f.listeners.size, 0); assert.deepEqual(f.counters(), { observations: 1, disconnects: 1 })
  const second = installPanelSections(f.root); assert.notEqual(second, dispose); second()
})

test('focus recovery is local and invalid native contracts fail loudly', () => {
  let focuses = 0
  recoverSectionFocus({ ownerDocument: { activeElement: {} }, contains: () => false }, { focus: () => focuses++ })
  assert.equal(focuses, 0)
  assert.throws(() => setPanelSectionExpanded({}, true), TypeError)
  assert.throws(() => installPanelSections({}), TypeError)
  const f = fixture(), a = f.makeSection(); a.section.querySelector = () => null
  assert.throws(() => installPanelSections(f.root), /direct summary/)
})

test('chrome headings, permalinks and chevrons share one token scale', () => {
  const css = readFileSync(new URL('../site/panel-section.css', import.meta.url), 'utf8')
  const root = css.match(/:root, \[data-agentic-heading-scale="document"\] \{([^}]+)\}/)[1]
  const fallback = name => root.match(new RegExp(`${name}:\\s*var\\([^,]+,\\s*([0-9.]+rem)\\)`))[1]
  const px = rem => parseFloat(rem) * 16
  const chrome = ['4xl,2.5rem', '3xl,2.25rem', '2xl,2rem', 'xl,1.75rem', 'lg,1.75rem', 'base,1.5rem']
  chrome.forEach((pair, index) => {
    const [sizeToken, line] = pair.split(',')
    const level = index + 1
    assert.equal(fallback(`--agentic-heading-${level}-size`), { '4xl': '2.25rem', '3xl': '1.875rem', '2xl': '1.5rem', xl: '1.25rem', lg: '1.125rem', base: '1rem' }[sizeToken])
    assert.equal(fallback(`--agentic-heading-${level}-line`), line)
    assert.equal(panelHeadingFontSizePx(level, false), px(fallback(`--agentic-heading-${level}-size`)))
  })
  assert.ok(css.includes('--agentic-heading-action-size: var(--agentic-control-height)'))
  assert.match(css, /inline-size: var\(--agentic-heading-action-size\)/)
  assert.match(css, /\.agentic-action-heading > bdi \{[^}]*text-overflow: ellipsis/)
  for (let level = 1; level <= 6; level += 1) {
    assert.match(css, new RegExp(`:where\\(h${level}\\), h${level}\\.agentic-action-heading, \\[data-agentic-heading-scale\\] h${level}\\[data-dashboard-primitive="heading"\\] \\{ font-size: var\\(--agentic-heading-${level}-size\\)`))
    assert.equal(css.split(`font-size: var(--agentic-heading-${level}-size)`).length, 2, `h${level} has one size rule`)
  }
  const scale = (name, level) => css.match(new RegExp(`\\n\\[data-agentic-heading-scale="${name}"\\] \\{([^}]+)\\}`))[1].match(new RegExp(`--agentic-heading-${level}-size: ([^;]+);`))[1]
  for (let level = 1; level <= 6; level += 1) {
    assert.equal(panelHeadingFontSizePx(level, true), px(scale('presentation', level).match(/,\s*([0-9.]+rem)/)[1]))
    if (level > 1) assert.equal(panelHeadingFontSizePx(level, true), panelHeadingFontSizePx(level - 1))
    assert.equal(scale('interface', level), 'var(--agentic-font-size-body)')
  }
})

test('React adapts the owner contract and uses native buttons without duplicate key handlers', () => {
  const adapter = readFileSync(new URL('../packages/react-panels/src/PanelSection.tsx', import.meta.url), 'utf8')
  assert.match(adapter, /from '\.\.\/\.\.\/\.\.\/site\/panel-section.js'/)
  assert.match(adapter, /hasExpanded \|\| !isCollapsed/)
  assert.match(adapter, /hidden=\{isCollapsed\}/)
  assert.match(adapter, /<button ref=\{trigger\} type="button"/)
  assert.doesNotMatch(adapter, /onKeyDown|@agentic-base|grph-shared|lucide|localStorage|addEventListener/)
  const css = readFileSync(new URL('../site/panel-section.css', import.meta.url), 'utf8')
  assert.match(css, /position: sticky;\s+inset-block-start: calc\(var\(--agentic-control-sticky-header-inset\) \+ var\(--agentic-section-offset, 0px\)\)/)
  assert.match(css, /overflow: auto; overscroll-behavior: contain/)
  assert.match(css, /\[hidden\] \{ display: none !important/)
  assert.match(css, /@media print/)
})

test('the native preview and offline cache both admit section runtime assets', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
  assert.match(read('../site/sw.js'), /panel-section\.js/)
  assert.match(read('../site/sw.js'), /panel-section\.css/)
  // The local server serves the offline list, so it needs no list of its own.
  assert.match(read('../scripts/dev.mjs'), /resolve\(site, "sw\.js"\)/)
})

test('panel surfaces use the active profile and share one border with their controls', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
  const profile = validateSharedUiProfile(read('../site/tokens/shared-ui-profile.json'))
  const surface = profile.tokens.find(token => token.key === 'surface.panel.background')
  surface.value = surface.value.replace('--agentic-theme-panel-bg', '--kg-panel-bg')
  assert.throws(() => validateSharedUiProfile(JSON.stringify(profile)), /Invalid shared UI profile/)

  const controls = read('../site/vendor/shared-ui-profile.css')
  for (const [, name] of controls.matchAll(/var\(\s*(--[\w-]+)/gu)) assert.match(name, /^--agentic-/u)
  assert.ok(read('../site/floating-panel.css').includes('--agentic-panel-control-border: var(--agentic-panel-border)'))
  assert.ok(controls.includes('border: var(--agentic-panel-control-border, var(--agentic-control-border))'))
  for (const [path, selector] of [
    ['../site/floating-panel.css', '.agentic-base-floating-panel {'],
    ['../site/collection-layout.css', '.agentic-collection-item {'],
    ['../site/vendor/shared-ui-profile.css', '.agentic-toggle-group {'],
  ]) {
    const rule = read(path).split(selector)[1]?.split('}')[0]
    assert.ok(rule?.includes('background: var(--agentic-panel-background)'), path)
  }
  const toolbar = read('../site/toolbar.css')
  assert.match(toolbar, /\.agentic-table-head,\s*\.agentic-panel-section-header\[data-agentic-sticky="true"\] \{\s*background: linear-gradient\(var\(--agentic-panel-background\), var\(--agentic-panel-background\)\) Canvas;/)
  assert.match(toolbar, /--agentic-control-sticky-header-inset: 0px;/)
  assert.match(toolbar, /\.agentic-sticky-header \{\s*position: sticky;\s*inset-block-start: var\(--agentic-control-sticky-header-inset\);/)
  for (const path of ['collection-layout.css', 'panel-section.css', 'skills-commands.css']) {
    const css = read('../site/' + path)
    assert.match(css, /@import "\.\/toolbar\.css";/)
    assert.match(css, /var\(--agentic-control-sticky-header-inset\)/)
    assert.doesNotMatch(css, /--agentic-control-sticky-header-inset\s*:/)
  }
})

test('collection layout picker retains controls and reports the chosen layout to the host', async () => {
  const { mountCollectionLayoutPicker } = await import('../site/collection-layout.js')
  const node = () => ({
    children: [], attrs: {}, dataset: {},
    setAttribute(key, value) { this.attrs[key] = value },
    append(child) { this.children.push(child) },
    replaceChildren(child) { this.children = [child] },
    addEventListener(key, listener) { this[key] = listener },
    remove() { this.removed = true },
  })
  const host = { ...node(), ownerDocument: { createElement: node, createElementNS: node } }
  const changes = []
  const picker = mountCollectionLayoutPicker(host, { layout: 'list', label: 'Media layout', onChange: value => changes.push(value) })
  const [control] = host.children
  const [list, card, grid] = control.children
  assert.deepEqual(control.children.map(button => button.title), ['List layout', 'Card layout', 'Grid layout'])
  assert.equal(list.attrs['aria-pressed'], 'true')
  grid.click()
  assert.deepEqual(changes, ['grid'])
  picker.setLayout('grid')
  assert.equal(grid.attrs['aria-pressed'], 'true')
  assert.equal(card.attrs['aria-pressed'], 'false')
  assert.equal(list.attrs['aria-pressed'], 'false')
  assert.throws(() => picker.setLayout('invalid'), RangeError)
  picker.destroy()
  assert.equal(control.removed, true)
})

test('native and React tabs share heading, body and group insets', () => {
  const css = readFileSync(new URL('../site/skills-commands.css', import.meta.url), 'utf8')
  assert.match(css, /min-block-size: var\(--agentic-toolbar-height\); align-content: center; margin-inline: var\(--agentic-control-padding-block\); padding: 0/)
  assert.match(css, /:is\(\.agentic-panel-tab-body, \.agentic-skills-body\) \{[^}]*padding: var\(--agentic-control-padding-block\)/)
  assert.match(css, /\.agentic-panel-tab-body \.agentic-panel-section, \.agentic-panel-section\.agentic-skills-group-section \{ padding-inline: 0;/)
  assert.match(css, /data-agentic-tab-viewport="true"\] \{ grid-template-rows: minmax\(0, 1fr\)/)
  assert.match(css, /\.agentic-panel-tab-toolbar \{[^}]*min-block-size: var\(--agentic-toolbar-height\); padding-inline: var\(--agentic-control-padding-block\)/)
})


test('offline panel entry resolves the complete source family once and in cascade order', () => {
  const site = new URL('../site/', import.meta.url)
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
  assert.equal(manifest.exports['./panels.css'], './site/panels.css')
  const entry = readFileSync(new URL('panels.css', site), 'utf8')
  const paths = [...entry.matchAll(/^@import "\.\/(.+?)";$/gm)].map(match => match[1])
  assert.deepEqual(paths, ['vendor/shared-ui-profile.css', 'toolbar.css', 'floating-panel.css',
    'panel-section.css', 'collection-layout.css', 'skills-commands.css'])
  assert.doesNotMatch(entry, /[{}]/)
  const worker = readFileSync(new URL('sw.js', site), 'utf8')
  for (const path of paths) {
    assert.ok(readFileSync(new URL(path, site)).length)
    assert.ok(worker.includes(`"./${path}"`), path)
  }
})
