import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = path => readFile(resolve(root, path), 'utf8')
const readJson = async path => JSON.parse(await read(path))

test('exports one optional-peer React panel adapter from the Design System package', async () => {
  const pkg = await readJson('package.json')
  const lock = await readJson('package-lock.json')
  assert.deepEqual(pkg.exports?.['./react/panels'], {
    types: './packages/react-panels/src/index.ts',
    import: './packages/react-panels/src/index.ts',
  })
  assert.deepEqual(pkg.peerDependenciesMeta?.react, { optional: true })
  assert.equal(pkg.peerDependencies?.react, '>=18')
  assert.deepEqual(lock.packages?.['']?.peerDependencies, pkg.peerDependencies)
  assert.deepEqual(lock.packages?.['']?.peerDependenciesMeta, pkg.peerDependenciesMeta)
})

test('React bridges reuse Design System runtime and canonical contracts', async () => {
  const [index, shell, tabs, button, group, close, runtimeTypes, contract, runtime] = await Promise.all([
    read('packages/react-panels/src/index.ts'),
    read('packages/react-panels/src/FloatingPanelShell.tsx'),
    read('packages/react-panels/src/FloatingPanelTabs.tsx'),
    read('packages/react-panels/src/PanelControlButton.tsx'),
    read('packages/react-panels/src/PanelControlGroup.tsx'),
    read('packages/react-panels/src/FloatingPanelCloseButton.tsx'),
    read('packages/react-panels/src/design-system-runtime.d.ts'),
    read('site/floating-panel-contract.d.ts'),
    read('site/toolbar-icons.js'),
  ])
  const controls = await readJson('site/icons.json')
  const sharedProfile = await read('site/vendor/shared-ui-profile.css')
  const panelStyles = await read('site/floating-panel.css')
  const roleUnion = contract.match(/^export type PanelControlName\s*=\s*([^\n]+)/mu)?.[1]
  const declaredRoles = roleUnion?.match(/'([a-z]+)'/gu)?.map(role => role.slice(1, -1))
  assert.deepEqual(declaredRoles, Object.keys(controls.panelControls))
  assert.match(contract, /export type FloatingPanelKind\s*=\s*'main' \| 'floating' \| 'bottom'/u)
  assert.match(contract, /panelKind\?: FloatingPanelKind/u)
  assert.match(contract, /dataAttributes\?: Readonly<Record<`data-\$\{string\}`, string>>/u)
  assert.match(contract, /selected\?: boolean/u)
  assert.match(index, /FloatingPanelShell/)
  assert.match(index, /FloatingPanelTabs/)
  assert.match(index, /PanelControlButton/)
  assert.match(index, /PanelControlGroup/)
  assert.match(index, /reference path="\.\/design-system-runtime\.d\.ts"/)
  assert.match(runtimeTypes, /\*site\/toolbar-icons\.js/)
  assert.match(shell, /\.\.\/\.\.\/\.\.\/site\/floating-panel\.css/)
  assert.match(shell, /\.\.\/\.\.\/\.\.\/site\/vendor\/shared-ui-profile\.css/)
  assert.match(shell, /\.\.\/\.\.\/\.\.\/site\/toolbar\.css/)
  assert.match(shell, /theme = 'inherit'/)
  assert.match(shell, /import \{ PanelControlGroup \} from '\.\/PanelControlGroup'/u)
  assert.match(shell, /onMinimizedChange\?: \(minimized: boolean\) => void/u)
  assert.match(shell, /onMinimizedChange\(true\)/u)
  assert.match(shell, /onMinimizedChange\(false\)/u)
  assert.match(shell, /<PanelControlGroup actions=\{/u)
  assert.match(shell, /\} minimized=\{minimized\} \/>/u)
  assert.match(shell, /colorScheme: theme === 'system' \? 'light dark' : theme/)
  assert.match(shell, /panelKind = 'floating'/u)
  assert.match(shell, /agentic-panel-main--collapsed/u)
  assert.match(shell, /agentic-panel-bottom--collapsed/u)
  assert.match(shell, /agentic-selection-outline/u)
  assert.match(shell, /assertProductDataAttributes\(dataAttributes\)/u)
  assert.match(shell, /RESERVED_DATA_ATTRIBUTES\.has\(name\)/u)
  assert.match(shell, /data-agentic-base-panel-kind=\{panelKind\}/u)
  assert.match(shell, /<aside[^>]*aria-label=\{ariaLabel\}/u)
  assert.doesNotMatch(shell, /<section[^>]*aria-label=\{ariaLabel\}/u)
  assert.match(shell, /onClick=\{onHeaderClick\} onDoubleClick=\{onHeaderDoubleClick\} onPointerDown=\{onHeaderPointerDown\}/u)
  assert.doesNotMatch(shell, /className\?:|panelClassName\?:/u)
  assert.match(shell, /\{minimized \? null : <div className="agentic-panel-body">\{children\}<\/div>\}/)
  assert.match(shell, /type RootGeometry = NonNullable<CanonicalFloatingPanelShellProps\['rootStyle'\]>/u)
  assert.match(shell, /type PanelGeometry = NonNullable<CanonicalFloatingPanelShellProps\['panelStyle'\]>/u)
  assert.match(shell, /style=\{\{ \.\.\.rootStyle, colorScheme:/u)
  assert.match(shell, /style=\{panelStyle\}/u)
  assert.match(contract, /export type FloatingPanelPanelStyle = Pick<React\.CSSProperties,[\s\S]*?'width'[\s\S]*?'height'[\s\S]*?'maxHeight'[\s\S]*?'zIndex'/u)
  assert.doesNotMatch(contract, /'background'|'border'|'boxShadow'|'color'|'fontFamily'/u)
  assert.match(tabs, /role="tablist"/)
  assert.match(button, /updatePanelControlButton\(/)
  assert.match(group, /updatePanelControlGroup\(/)
  assert.match(close, /control="close"/)
  assert.match(runtime, /export function updatePanelControlButton/)
  assert.match(runtime, /export function updatePanelControlGroup/)
  assert.match(runtime, /export function resolvePanelControlRoles/)
  assert.match(sharedProfile, /\.agentic-selection-outline\s*\{/u)
  assert.match(panelStyles, /\.agentic-panel-main--collapsed\.agentic-panel-main/u)
  assert.match(panelStyles, /\.agentic-panel-bottom--collapsed/u)
  for (const source of [index, shell, tabs, button, group, close]) {
    assert.doesNotMatch(source, /@agentic-base|PANEL_CONTROL_(?:ICONS|LABELS|ORDER)/)
  }
})

test('canvas tool roles resolve to owned glyphs and unique keyboard shortcuts', async () => {
  const library = await readJson('site/icons.json')
  const { validateIconLibrary } = await import('./design-system-icon-profile.mjs')
  assert.equal(validateIconLibrary(JSON.stringify(library)).canvasTools.edge.hotkey, 'E')
  library.canvasTools.node.hotkey = library.canvasTools.pan.hotkey
  assert.throws(() => validateIconLibrary(JSON.stringify(library)), /invalid canvas tool/)
})

test('Share2 glyph and semantic webAppActions roles enforce lucide-react 0.562.0 provenance and button invariants', async () => {
  const library = await readJson('site/icons.json')
  const [index, canvasToolSource] = await Promise.all([
    read('packages/react-panels/src/index.ts'),
    read('packages/react-panels/src/CanvasToolIcon.tsx'),
  ])
  const { validateIconLibrary } = await import('./design-system-icon-profile.mjs')
  const {
    webAppActions,
    createWebAppActionIcon,
    getWebAppActionLabel,
    applyWebAppAction,
    createWebAppActionButton,
    hydrateWebAppActions,
  } = await import('../site/toolbar-icons.js')

  const validated = validateIconLibrary(JSON.stringify(library))
  assert.equal(validated.version, '1.5.0')
  assert.equal(validated.source.package, 'lucide-react')
  assert.equal(validated.source.version, '0.562.0')
  assert.equal(validated.source.licenseSha256, '3c57143f22dac950efebf84002e360bba5458c7b90fe583b0667aaaef1a7256e')
  assert.deepEqual(validated.icons.Share2, [
    ['circle', { cx: '18', cy: '5', r: '3' }],
    ['circle', { cx: '6', cy: '12', r: '3' }],
    ['circle', { cx: '18', cy: '19', r: '3' }],
    ['line', { x1: '8.59', x2: '15.42', y1: '13.51', y2: '17.49' }],
    ['line', { x1: '15.41', x2: '8.59', y1: '6.51', y2: '10.49' }],
  ])
  assert.deepEqual(webAppActions, {
    share: { icon: 'Share2', label: 'Share' },
    export: { icon: 'Download', label: 'Export' },
    openFile: { icon: 'FileInput', label: 'Open file' },
  })
  assert.equal(getWebAppActionLabel('share'), 'Share')
  assert.equal(getWebAppActionLabel('export'), 'Export')
  assert.equal(getWebAppActionLabel('openFile'), 'Open file')
  assert.throws(() => getWebAppActionLabel('unknown'), RangeError)

  const tampered = structuredClone(library)
  tampered.webAppActions.share.label = 'Custom Share'
  assert.throws(() => validateIconLibrary(JSON.stringify(tampered)), /web app action ownership: share/)

  const makeEl = name => {
    const attrs = new Map()
    const classes = new Set()
    return {
      localName: name,
      ownerDocument: doc,
      dataset: {},
      children: [],
      classList: {
        add: c => classes.add(c),
        [Symbol.iterator]: () => classes[Symbol.iterator](),
      },
      get title() { return attrs.get('title') ?? '' },
      set title(v) { attrs.set('title', String(v)) },
      getAttribute: k => attrs.get(k) ?? null,
      hasAttribute: k => attrs.has(k),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      append(...nodes) { this.children.push(...nodes) },
      replaceChildren(...nodes) { this.children = nodes },
    }
  }
  const doc = { createElement: makeEl, createElementNS: (_ns, name) => makeEl(name) }

  const shareBtn = createWebAppActionButton('share', doc)
  assert.equal(shareBtn.getAttribute('aria-label'), 'Share')
  assert.equal(shareBtn.title, 'Share')
  assert.equal(shareBtn.dataset.agenticWebAppAction, 'share')
  assert.equal(shareBtn.children[0].children.length, 5)
  assert.equal(createWebAppActionIcon('openFile', doc).children.length, 4)

  const badBtn = makeEl('button')
  badBtn.setAttribute('aria-label', 'Forked Label')
  assert.throws(() => applyWebAppAction(badBtn, 'export'), /cannot override its canonical aria-label/)

  const hydrateBtn = makeEl('button')
  hydrateBtn.dataset.agenticWebAppAction = 'openFile'
  assert.equal(hydrateWebAppActions({ querySelectorAll: () => [hydrateBtn] }), 1)
  assert.equal(hydrateBtn.getAttribute('aria-label'), 'Open file')

  assert.match(canvasToolSource, /export function WebAppActionIcon/u)
  assert.match(index, /WebAppActionIcon, webAppActions/u)
  assert.match(index, /WebAppActionId/u)
})
