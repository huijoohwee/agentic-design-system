import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createUsageNotes, createUsageNotesIcon } from 'agentic-design-system/usage-notes'

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')

test('UsageNotes exposes one native renderer, one central glyph and one style owner', () => {
  assert.equal(typeof createUsageNotesIcon, 'function')
  const library = JSON.parse(read('site/icons.json'))
  assert.ok(library.icons.StickyNote.length)
  for (const file of readdirSync(new URL('../site/', import.meta.url))) {
    if (!/\.(?:css|m?js)$/u.test(file) || /^usage-notes\./u.test(file)) continue
    assert.doesNotMatch(read('site/' + file), /\.agentic-usage-notes|function createUsageNotes|registry-(?:fold|note-)/u, file)
  }
  assert.equal(import.meta.resolve('agentic-design-system/usage-notes.css'), new URL('../site/usage-notes.css', import.meta.url).href)
  const adapter = read('packages/react-usage-notes/src/index.tsx')
  assert.match(adapter, /createUsageNotes\(props,/u)
  for (const source of [adapter, read('site/app.js'), read('site/registry.css')]) {
    assert.doesNotMatch(source, /registry-(?:fold|note-)|agentic-usage-notes-|StickyNote|function usageButton/u)
  }
  assert.match(read('site/app.js'), /import \{ createUsageNotes \} from "\.\/usage-notes\.js"/u)
  assert.match(read('site/usage-notes.js'), /createDesignIcon\('StickyNote'/u)
})

test('UsageNotes rejects consumer rendering, styles, empty content and custom controls', () => {
  const valid = { name: 'Panel', content: 'Panel notes' }
  for (const extra of [{ style: {} }, { className: 'custom' }, { icon: 'X' }, { onClick() {} },
    { content: [] }, { name: ' ' }, { content: [{ html: '<img>' }] }, { content: [{ code: 'x', style: {} }] },
    { usage: [] }, { points: [['Do']] }, { points: [['Do', { html: '<b>' }]] }, { properties: [['name', 'string']] }]) {
    assert.throws(() => createUsageNotes({ ...valid, ...extra }, null), /UsageNotes/u)
  }
})

test('each component note names real imports, functions, classes and props', async () => {
  const { COMPONENT_GROUPS } = await import('../site/registry-previews.js')
  const { exports } = JSON.parse(read('package.json'))
  const entrySource = entry => read(exports['./' + entry].import ?? exports['./' + entry])
  const files = (folder, pattern) => readdirSync(new URL('../' + folder, import.meta.url), { recursive: true })
    .filter(path => pattern.test(path) && path !== 'registry-previews.js').map(path => read(folder + path)).join('\n')
  const source = files('packages/', /\.tsx?$/u) + files('site/', /\.d\.m?ts$/u)
  const styles = files('site/', /\.css$/u)
  for (const { name, entry, react, usage } of COMPONENT_GROUPS.flatMap(group => group.components)) {
    if (usage.module) {
      const exported = usage.default ? /export default function/u : new RegExp(`export [^\\n]*\\b${react[0]}\\b`, 'u')
      assert.match(entrySource(usage.module), exported, name)
      for (const [props] of usage.properties) {
        if (props.startsWith('…')) continue
        for (const prop of props.split(/ \/ |, /u)) assert.match(source, new RegExp(`\\b${prop}\\b`, 'u'), `${name}: ${prop}`)
      }
      continue
    }
    for (const { code } of usage.apply.filter(part => part.code)) {
      const call = /^(\w+)\(\w/u.exec(code)?.[1]
      if (call) assert.match(entrySource(entry), new RegExp(`export function ${call}\\b`, 'u'), name)
      if (code.startsWith('agentic-')) assert.ok(styles.includes('.' + code), `${name}: ${code}`)
    }
  }
})
