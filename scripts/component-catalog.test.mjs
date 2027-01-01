import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { COMPONENT_RECORDS } from '../site/component-catalog.js'
import { invokeRegistryTool, REGISTRY_TOOL_DEFINITIONS } from '../site/registry-query.js'
import { readThemeBindings, TOKEN_CATEGORIES } from '../site/token-catalog.js'

const read = path => readFileSync(new URL('../site/' + path, import.meta.url), 'utf8')
const catalog = JSON.parse(read('catalog.json'))
const profiles = catalog.registry.profiles.map(({ source }) => JSON.parse(read(source)))
const call = (name, args) => invokeRegistryTool(name, args, { catalog, profiles, bindings: readThemeBindings(read('graph-theme.css')) })
const found = query => call('design_registry_search', { query }).results.filter(({ kind }) => kind === 'component')

test('an agent finds the one shared component by a common name, with how to use it', () => {
  for (const [query, name] of [['toast', 'Notifications'], ['Accordion', 'Panel sections'], ['modal', 'Dialog'], ['primary button', 'Action'],
    ['skeleton', 'Progress'], ['empty state', 'Region message'], ['date picker', 'Calendar'], ['tooltip', 'Hover help'], ['command palette', 'Skills and commands'], ['probe tree', 'Widget card'], ['media panel', 'Widget card']]) {
    assert.deepEqual(found(query).map(component => component.name), [name], query)
  }
  const [notifications] = found('snackbar')
  assert.deepEqual(call('design_registry_get', { id: notifications.id, kind: 'component' }), notifications)
  assert.deepEqual([notifications.entry, Object.keys(notifications.guide)], ['feedback', ['provide', 'prefer', 'avoid']])
  assert.throws(() => call('design_registry_get', { id: 'component:carousel' }), RangeError)
})

test('owner and scope queries stay about owners, and the tool tells agents to look before they build', () => {
  for (const query of ['@agentic', '#graph', '/components']) assert.deepEqual(found(query), [], query)
  assert.equal(found('').length, COMPONENT_RECORDS.length)
  const [search, get] = REGISTRY_TOOL_DEFINITIONS
  assert.match(search.description, /Search before building one/u)
  assert.ok(get.inputSchema.properties.kind.enum.includes('component'))
})

test('the catalog is plain data that loads without a page', () => {
  assert.doesNotMatch(read('component-catalog.js'), /^import\b/mu)
  assert.ok(COMPONENT_RECORDS.every(record => Object.isFrozen(record)))
})

test('an agent finds a token by the words a designer uses', () => {
  const tokens = query => call('design_registry_search', { query }).results.flatMap(row => row.tokens ?? []).map(token => token.cssVar)
  for (const [query, name] of [['focus ring', '--kg-focus-ring'], ['primary color', '--agentic-intent-primary-text'], ['danger text color', '--agentic-intent-danger-text'],
    ['panel radius', '--agentic-panel-radius'], ['border radius', '--agentic-control-radius'], ['font size', '--agentic-font-size-body'], ['overlay shadow', '--agentic-overlay-shadow']]) {
    assert.ok(tokens(query).includes(name), query)
  }
  assert.deepEqual(call('design_registry_search', { query: 'carousel slide' }).results, [])
  const [profile] = call('design_registry_search', { query: 'focus ring' }).results
  for (const field of ['permissionEvidence', 'licenseEvidence', 'consumerPins']) {
    assert.ok(!(field in profile) && field in call('design_registry_get', { id: profile.id }), field)
  }
})

test('the token sections list every token once, with the value each theme uses', () => {
  const sections = TOKEN_CATEGORIES.map(({ id }) => call('design_registry_get', { id: `section:/${id}` }))
  const listed = sections.flatMap(section => section.tokens)
  assert.deepEqual(listed.map(token => token.cssVar).sort(), profiles.flatMap(profile => profile.tokens.map(token => token.cssVar)).sort())
  const token = name => listed.find(({ cssVar }) => cssVar === name)
  assert.deepEqual(token('--agentic-panel-background'), { id: 'token:shared-ui:surface.panel.background', cssVar: '--agentic-panel-background', light: '#ffffff', dark: '#020b2a', black: '#0a0a0a' })
  assert.equal(token('--agentic-panel-radius').value, '8px')
  assert.ok(listed.every(item => 'value' in item || ('light' in item && 'dark' in item && 'black' in item)))
  assert.equal(call('design_registry_get', { id: 'section:/components' }).components.length, COMPONENT_RECORDS.length)
  assert.equal(call('design_registry_get', { id: 'section:/overview' }).tokens, undefined)
})

test('the project and the plugin start the same server, from any folder', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const servers = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8')).mcpServers
  const project = servers('.mcp.json')['agentic-design-system'], plugin = servers('.claude-plugin/plugin.json')['agentic-design-system']
  assert.deepEqual(plugin.args, ['${CLAUDE_PLUGIN_ROOT}/' + project.args[0], ...project.args.slice(1)])
  const hello = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'check', version: '1' } } }
  const run = spawnSync(process.execPath, plugin.args.map(arg => arg.replace('${CLAUDE_PLUGIN_ROOT}/', root)), { cwd: tmpdir(), input: `${JSON.stringify(hello)}\n`, encoding: 'utf8', timeout: 20_000 })
  const { instructions } = JSON.parse(run.stdout).result
  assert.match(instructions, /before you audit, extend or design/u)
  for (const [, id] of instructions.matchAll(/(section:\/[a-z-]+)/gu)) assert.equal(call('design_registry_get', { id }).id, id)
})
