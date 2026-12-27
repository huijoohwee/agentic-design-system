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
    { content: [] }, { name: ' ' }, { content: [{ html: '<img>' }] }, { content: [{ code: 'x', style: {} }] }]) {
    assert.throws(() => createUsageNotes({ ...valid, ...extra }, null), /UsageNotes/u)
  }
})
