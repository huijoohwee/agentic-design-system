import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

test('panel menu uses the shared collection presentation and exposes one owner', () => {
  const component = readFileSync(new URL('../packages/react-panels/src/PanelMenuItem.tsx', import.meta.url), 'utf8')
  const exports = readFileSync(new URL('../packages/react-panels/src/index.ts', import.meta.url), 'utf8')
  assert.match(component, /agentic-design-system\/collection-layout\.css/u)
  assert.match(component, /className="agentic-collection-item" data-layout="list"/u)
  assert.match(component, /aria-disabled=\{disabled\}/u)
  assert.match(component, /event\.key === 'Enter' \|\| event\.key === ' '/u)
  assert.match(exports, /export \{ PanelMenuItem \} from '.\/PanelMenuItem'/u)
})
