import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSourceFileTree, flattenVisibleSourceFileTree, expandSourceFolderAncestors, toggleSourceFolderPath} from '../site/source-explorer.js'
test('keeps stable IDs, input order and folder visibility while selecting a nested source', () => {
  const {root} = buildSourceFileTree([{id:'p',name:'Plan/Inputs/Price',active:true},{id:'r',name:'Plan/Report'}])
  const expandedPaths = expandSourceFolderAncestors({expandedPaths:new Set(),selectedFolderPath:'Plan/Inputs'})
  const visible = paths => flattenVisibleSourceFileTree({root, expandedPaths:paths})
  assert.deepEqual(visible(expandedPaths).map(row=>row.path), ['Plan','Plan/Inputs','Plan/Inputs/Price','Plan/Report'])
  assert.equal(visible(expandedPaths)[2].fileId, 'p')
  assert.deepEqual(visible(toggleSourceFolderPath(expandedPaths,'Plan')).map(row=>row.path), ['Plan'])
})

import { indexTreeRows, treeGuideSegments, sourceTreeFileIcon } from '../site/source-explorer.js'
test('guides connect visible ancestors to selection and hover in both tree surfaces', () => {
  const index = indexTreeRows([
    { key: 'docs', depth: 0 }, { key: 'a', depth: 1 }, { key: 'a/one', depth: 2 },
    { key: 'seeds', depth: 1 }, { key: 'first', depth: 2 }, { key: 'selected', depth: 2 },
    { key: 'after', depth: 2 }, { key: 'outside', depth: 0 },
  ])
  const segments = (key, targets = ['selected']) => treeGuideSegments(index, key, targets).map(row => row.key)
  assert.deepEqual(segments('a/one'), ['docs'])
  assert.deepEqual(segments('first'), ['docs', 'seeds'])
  assert.deepEqual(segments('selected'), ['docs', 'seeds'])
  assert.deepEqual(segments('after'), [])
  assert.deepEqual(segments('after', ['selected', 'after']), ['docs', 'seeds'])
  assert.deepEqual(segments('first', ['missing']), [])
  assert.equal(sourceTreeFileIcon('example.py'), 'FileCode2')
})
