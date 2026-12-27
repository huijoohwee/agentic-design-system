import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test('Graph theme resolves to the shared Design System stylesheet', () => {
  const exported = fileURLToPath(import.meta.resolve('agentic-design-system/graph-theme.css'));
  const source = fileURLToPath(new URL('../site/graph-theme.css', import.meta.url));
  assert.equal(realpathSync(exported), realpathSync(source));
  assert.match(readFileSync(exported, 'utf8'), /--agentic-theme-accent:\s*var\(--kg-accent\)/u);
  assert.match(readFileSync(new URL('../site/registry.css', import.meta.url), 'utf8'), /@import ['"]\.\/graph-theme\.css['"]/u);
  // The shared UI profile owns the control outline; a theme mapping would be a second value.
  assert.doesNotMatch(readFileSync(exported, 'utf8'), /--agentic-theme-control-border\s*:/u);
  assert.doesNotMatch(readFileSync(new URL('../site/registry.css', import.meta.url), 'utf8'), /--agentic-theme-[\w-]+\s*:/u);
});
