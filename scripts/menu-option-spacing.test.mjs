import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('menu options use the shared control height without additional vertical padding', () => {
  const css = readFileSync(new URL('../site/vendor/shared-ui-profile.css', import.meta.url), 'utf8')
  const rules = [...css.matchAll(/\.agentic-menu-option\s*\{([^}]+)\}/gu)]
  assert.equal(rules.length, 1)
  assert.match(rules[0][1], /min-block-size: var\(--agentic-control-height\)/u)
  assert.match(rules[0][1], /padding-block: 0;/u)
})
