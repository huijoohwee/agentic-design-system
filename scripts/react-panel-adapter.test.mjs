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
