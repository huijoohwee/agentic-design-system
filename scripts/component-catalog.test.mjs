import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { COMPONENT_RECORDS } from '../site/component-catalog.js'
import { invokeRegistryTool, REGISTRY_TOOL_DEFINITIONS } from '../site/registry-query.js'

const read = path => readFileSync(new URL('../site/' + path, import.meta.url), 'utf8')
const catalog = JSON.parse(read('catalog.json'))
const profiles = catalog.registry.profiles.map(({ source }) => JSON.parse(read(source)))
const call = (name, args) => invokeRegistryTool(name, args, { catalog, profiles })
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
