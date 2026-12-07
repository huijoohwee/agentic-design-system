import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  MAX_COMMENT_THREADS,
  MAX_THREAD_REPLIES,
  extractDocumentOutline,
  findAndReplaceDocument,
  bindDocumentVariables,
  createThreadCommentStore,
} from '../site/document-outline.js'

test('package exports ./document-outline with matching TypeScript declarations', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.deepEqual(pkg.exports['./document-outline'], {
    types: './site/document-outline.d.ts',
    import: './site/document-outline.js',
  })
  const dynamicMod = await import('agentic-design-system/document-outline')
  assert.equal(dynamicMod.extractDocumentOutline, extractDocumentOutline)
  assert.equal(dynamicMod.findAndReplaceDocument, findAndReplaceDocument)
  assert.equal(dynamicMod.bindDocumentVariables, bindDocumentVariables)
  assert.equal(dynamicMod.createThreadCommentStore, createThreadCommentStore)
  const dts = await readFile(new URL('../site/document-outline.d.ts', import.meta.url), 'utf8')
  for (const symbol of [
    'extractDocumentOutline',
    'findAndReplaceDocument',
    'bindDocumentVariables',
    'createThreadCommentStore',
  ]) {
    assert.match(dts, new RegExp(`export declare function ${symbol}\\b`, 'u'))
  }
})

test('extractDocumentOutline parses ATX hierarchy, deduplicates slugs, and ignores fenced blocks', () => {
  const markdown = [
    '# Executive Summary',
    'Introductory paragraph with #not-a-heading and    # indented code.',
    '```md',
    '# Ignored Backtick Heading',
    '## Also Ignored',
    '```',
    '## Quarterly Metrics ##',
    '~~~yaml',
    '### Ignored Tilde Heading',
    '~~~',
    '#### Deep Metric Detail',
    '## Quarterly Metrics',
    '### Quarterly Metrics',
    '# Appendix: Notes & Café',
    '```inline-code-not-fence```',
    '## Post Inline Code Heading',
  ].join('\n')

  const outline = extractDocumentOutline(markdown)
  assert.ok(Object.isFrozen(outline))
  assert.ok(outline.every(item => Object.isFrozen(item)))

  assert.deepEqual(outline, [
    {
      id: 'executive-summary',
      slug: 'executive-summary',
      level: 1,
      text: 'Executive Summary',
      line: 1,
      parentId: null,
    },
    {
      id: 'quarterly-metrics',
      slug: 'quarterly-metrics',
      level: 2,
      text: 'Quarterly Metrics',
      line: 7,
      parentId: 'executive-summary',
    },
    {
      id: 'deep-metric-detail',
      slug: 'deep-metric-detail',
      level: 4,
      text: 'Deep Metric Detail',
      line: 11,
      parentId: 'quarterly-metrics',
    },
    {
      id: 'quarterly-metrics-2',
      slug: 'quarterly-metrics-2',
      level: 2,
      text: 'Quarterly Metrics',
      line: 12,
      parentId: 'executive-summary',
    },
    {
      id: 'quarterly-metrics-3',
      slug: 'quarterly-metrics-3',
      level: 3,
      text: 'Quarterly Metrics',
      line: 13,
      parentId: 'quarterly-metrics-2',
    },
    {
      id: 'appendix-notes-cafe',
      slug: 'appendix-notes-cafe',
      level: 1,
      text: 'Appendix: Notes & Café',
      line: 14,
      parentId: null,
    },
    {
      id: 'post-inline-code-heading',
      slug: 'post-inline-code-heading',
      level: 2,
      text: 'Post Inline Code Heading',
      line: 16,
      parentId: 'appendix-notes-cafe',
    },
  ])
})

test('extractDocumentOutline honors maxHeadingLevel, slug collision avoidance, and validation', () => {
  const md = '# Heading-2\r\n````md\r\n```\r\n# Inside Four-Tick Fence\r\n````\r\n## Heading\r\n## Heading\r\n#### Excluded Level 4'
  const filtered = extractDocumentOutline(md, { maxHeadingLevel: 3 })
  assert.deepEqual(
    filtered.map(item => ({ slug: item.slug, line: item.line, parentId: item.parentId })),
    [
      { slug: 'heading-2', line: 1, parentId: null },
      { slug: 'heading', line: 6, parentId: 'heading-2' },
      { slug: 'heading-3', line: 7, parentId: 'heading-2' },
    ],
  )
  assert.deepEqual(extractDocumentOutline(''), [])
  assert.equal(extractDocumentOutline('# ***')[0].slug, 'section')
  assert.throws(() => extractDocumentOutline(null), TypeError)
  assert.throws(() => extractDocumentOutline('# Title', { maxHeadingLevel: 0 }), RangeError)
  assert.throws(() => extractDocumentOutline('# Title', { maxHeadingLevel: 7 }), RangeError)
})

test('findAndReplaceDocument safely escapes metacharacters and literal dollar replacements', () => {
  const source = 'Formula {{Sales!D4}} costs $50.00; backup {{Sales!D4}} costs $50.00 (a+b*c?).'
  const metaResult = findAndReplaceDocument(source, '{{Sales!D4}}', '$&-$100')
  assert.ok(Object.isFrozen(metaResult))
  assert.ok(Object.isFrozen(metaResult.matches))
  assert.equal(metaResult.matchCount, 2)
  assert.equal(metaResult.replacedCount, 2)
  assert.equal(
    metaResult.nextText,
    'Formula $&-$100 costs $50.00; backup $&-$100 costs $50.00 (a+b*c?).',
  )
  assert.equal(metaResult.matches[0].startOffset, 8)
  assert.equal(metaResult.matches[0].endOffset, 20)
  assert.ok(metaResult.matches[0].excerpt.includes('{{Sales!D4}}'))

  const regexLiteral = findAndReplaceDocument(source, '(a+b*c?)', '[verified]')
  assert.equal(regexLiteral.matchCount, 1)
  assert.ok(regexLiteral.nextText.endsWith('[verified].'))

  const emptyQuery = findAndReplaceDocument(source, '', 'ignored')
  assert.deepEqual(emptyQuery, {
    nextText: source,
    matchCount: 0,
    replacedCount: 0,
    matches: [],
  })
})

test('findAndReplaceDocument supports matchCase, wholeWord, and single replacement', () => {
  const text = 'Plan planned replan PLAN! Cost $50 vs $500 and ref$50.'

  const caseInsensitiveWhole = findAndReplaceDocument(text, 'plan', 'Goal', {
    matchCase: false,
    wholeWord: true,
    replaceAll: true,
  })
  assert.equal(caseInsensitiveWhole.matchCount, 2)
  assert.equal(caseInsensitiveWhole.replacedCount, 2)
  assert.equal(
    caseInsensitiveWhole.nextText,
    'Goal planned replan Goal! Cost $50 vs $500 and ref$50.',
  )

  const caseSensitiveSingle = findAndReplaceDocument(text, 'plan', 'Goal', {
    matchCase: true,
    wholeWord: false,
    replaceAll: false,
  })
  assert.equal(caseSensitiveSingle.matchCount, 2)
  assert.equal(caseSensitiveSingle.replacedCount, 1)
  assert.equal(
    caseSensitiveSingle.nextText,
    'Plan Goalned replan PLAN! Cost $50 vs $500 and ref$50.',
  )

  const currencyWhole = findAndReplaceDocument(text, '$50', '$75', { wholeWord: true })
  assert.equal(currencyWhole.matchCount, 1)
  assert.equal(
    currencyWhole.nextText,
    'Plan planned replan PLAN! Cost $75 vs $500 and ref$50.',
  )

  const astral = findAndReplaceDocument('📊plan📊 vs 𝕬plan', 'plan', 'goal', { wholeWord: true })
  assert.equal(astral.matchCount, 1)
  assert.equal(astral.nextText, '📊goal📊 vs 𝕬plan')

  assert.throws(() => findAndReplaceDocument(12, 'a'), TypeError)
  assert.throws(() => findAndReplaceDocument('a', 'a', 'b', { matchCase: 'yes' }), TypeError)
})

test('bindDocumentVariables resolves workbook refs and metrics outside fenced and inline code', () => {
  const values = new Map([
    ['A1', 'Q4 Operating Memo'],
    ['Sales!D4', '$142,800'],
    ["'Regional Summary'!B8", '18.4%'],
    ['zero_delta', 0],
  ])
  const markdown = [
    '# {{ A1 }}',
    'Net bookings reached {{Sales!D4}} with margin {{ \'Regional Summary\'!B8 }} and delta {{zero_delta}}.',
    'Unresolved placeholder stays literal: {{Unknown!Z9}} and Brace {{{A1}}}.',
    'Inline code `{{Sales!D4}}` and double `` ` {{A1}} `` stay untouched, while unclosed `tick {{A1}} binds.',
    '```txt',
    '{{Sales!D4}} inside fenced code must not bind',
    '```',
    '~~~',
    '{{A1}} inside tilde fence must not bind',
    '~~~',
  ].join('\n')

  const result = bindDocumentVariables(markdown, token => values.get(token))
  assert.ok(Object.isFrozen(result))
  assert.ok(Object.isFrozen(result.bindings))
  assert.equal(result.bindings.length, 7)

  for (const binding of result.bindings) {
    assert.ok(Object.isFrozen(binding))
    assert.equal(markdown.slice(binding.startOffset, binding.endOffset), binding.raw)
  }

  assert.deepEqual(
    result.bindings.map(({ token, value, resolved }) => ({ token, value, resolved })),
    [
      { token: 'A1', value: 'Q4 Operating Memo', resolved: true },
      { token: 'Sales!D4', value: '$142,800', resolved: true },
      { token: "'Regional Summary'!B8", value: '18.4%', resolved: true },
      { token: 'zero_delta', value: '0', resolved: true },
      { token: 'Unknown!Z9', value: null, resolved: false },
      { token: 'A1', value: 'Q4 Operating Memo', resolved: true },
      { token: 'A1', value: 'Q4 Operating Memo', resolved: true },
    ],
  )

  assert.ok(result.rendered.startsWith('# Q4 Operating Memo\n'))
  assert.ok(result.rendered.includes('Net bookings reached $142,800 with margin 18.4% and delta 0.'))
  assert.ok(result.rendered.includes('{{Unknown!Z9}} and Brace {Q4 Operating Memo}.'))
  assert.ok(result.rendered.includes('Inline code `{{Sales!D4}}` and double `` ` {{A1}} `` stay untouched'))
  assert.ok(result.rendered.includes('while unclosed `tick Q4 Operating Memo binds.'))
  assert.ok(result.rendered.includes('```txt\n{{Sales!D4}} inside fenced code must not bind\n```'))
  assert.ok(result.rendered.includes('~~~\n{{A1}} inside tilde fence must not bind\n~~~'))

  const escaped = bindDocumentVariables('Empty {{   }} and \\`{{A1}} vs \\\\`{{A1}}`', token => values.get(token))
  assert.equal(escaped.rendered, 'Empty {{   }} and \\`Q4 Operating Memo vs \\\\`{{A1}}`')
  assert.equal(escaped.bindings.length, 1)

  assert.throws(() => bindDocumentVariables('{{A1}}', null), TypeError)
})

test('createThreadCommentStore manages cross-surface threads immutably across documents, cells, rows, and slides', () => {
  const store = createThreadCommentStore()
  assert.ok(Object.isFrozen(store))

  const docThread = store.addThread({
    id: 't-doc',
    targetId: 'doc:memo#12-28',
    targetKind: 'document',
    quote: 'operating margin',
    author: 'Elena',
    text: 'Confirm latest margin assumption.',
    createdAt: '2026-12-06T09:00:00Z',
  })
  const cellThread = store.addThread({
    id: 't-cell',
    targetId: 'Sheet1!B4',
    targetKind: 'cell',
    author: 'Marcus',
    text: 'Check formula rounding.',
    createdAt: '2026-12-06T09:05:00Z',
  })
  store.addThread({
    id: 't-row',
    targetId: 'row:12',
    targetKind: 'row',
    author: 'Priya',
    text: 'Verify fulfillment status.',
    createdAt: '2026-12-06T09:10:00Z',
  })
  store.addThread({
    id: 't-slide',
    targetId: 'slide:2',
    targetKind: 'slide',
    author: 'Devon',
    text: 'Align chart subtitle.',
    createdAt: '2026-12-06T09:15:00Z',
  })

  const snapBeforeReply = store.toJSON()
  assert.equal(snapBeforeReply.length, 4)
  assert.ok(Object.isFrozen(snapBeforeReply))
  assert.ok(Object.isFrozen(docThread))
  assert.ok(Object.isFrozen(docThread.replies))

  const withReply = store.replyThread('t-cell', {
    id: 'r-1',
    author: 'Elena',
    text: 'Updated to two decimal places.',
    createdAt: '2026-12-06T09:20:00Z',
  })
  assert.equal(cellThread.replies.length, 0)
  assert.equal(snapBeforeReply[1].replies.length, 0)
  assert.equal(withReply.replies.length, 1)
  assert.equal(withReply.replies[0].text, 'Updated to two decimal places.')

  const resolvedCell = store.resolveThread('t-cell', true)
  assert.equal(resolvedCell.resolved, true)
  assert.equal(store.listThreads({ includeResolved: false }).length, 3)
  assert.equal(store.listThreads({ targetKind: 'cell', includeResolved: false }).length, 0)
  assert.equal(store.listThreads({ targetKind: 'cell', includeResolved: true }).length, 1)
  assert.equal(store.listThreads({ targetKind: 'row' })[0].targetId, 'row:12')
  assert.equal(store.getThreadsForTarget('slide:2')[0].id, 't-slide')
  assert.deepEqual(store.getThreadsForTarget(''), [])

  store.resolveThread('t-cell', false)
  assert.equal(store.getThreadsForTarget('Sheet1!B4')[0].resolved, false)

  const clonedStore = createThreadCommentStore(store.toJSON())
  assert.deepEqual(clonedStore.toJSON(), store.toJSON())

  assert.equal(store.deleteThread('t-row'), true)
  assert.equal(store.deleteThread('t-row'), false)
  assert.equal(store.toJSON().length, 3)
  assert.equal(clonedStore.toJSON().length, 4)
})

test('createThreadCommentStore enforces deterministic IDs, validation, and thread/reply bounds', () => {
  const bounded = createThreadCommentStore()
  for (let i = 0; i < MAX_COMMENT_THREADS; i += 1) {
    bounded.addThread({
      targetId: `Sheet1!A${i + 1}`,
      targetKind: 'cell',
      author: 'Reviewer',
      text: `Note ${i + 1}`,
    })
  }
  assert.equal(bounded.toJSON().length, MAX_COMMENT_THREADS)
  assert.equal(bounded.toJSON()[0].id, 'thread-1')
  assert.throws(
    () => bounded.addThread({ targetId: 'Sheet1!Z9', targetKind: 'cell', author: 'Reviewer', text: 'Overflow' }),
    RangeError,
  )

  for (let r = 0; r < MAX_THREAD_REPLIES; r += 1) {
    bounded.replyThread('thread-1', { author: 'Reviewer', text: `Reply ${r + 1}` })
  }
  assert.equal(bounded.getThreadsForTarget('Sheet1!A1')[0].replies.length, MAX_THREAD_REPLIES)
  assert.throws(
    () => bounded.replyThread('thread-1', { author: 'Reviewer', text: 'Reply overflow' }),
    RangeError,
  )
  assert.throws(
    () => bounded.replyThread('missing-thread', { author: 'Reviewer', text: 'No target' }),
    RangeError,
  )
  const externalSeed = [{
    id: 'seed-1',
    targetId: 'Sheet1!C3',
    targetKind: 'cell',
    author: 'Reviewer',
    text: 'Initial note',
    createdAt: 1_700_000_000_000,
    replies: [{ id: 'sr-1', author: 'Editor', text: 'Ack', createdAt: 1_700_000_060_000 }],
  }]
  const seeded = createThreadCommentStore(externalSeed)
  externalSeed[0].text = 'Mutated outside'
  externalSeed[0].replies.push({ id: 'sr-2', author: 'Editor', text: 'Mutated reply' })
  assert.equal(seeded.toJSON()[0].text, 'Initial note')
  assert.equal(seeded.toJSON()[0].replies.length, 1)
  assert.equal(JSON.parse(JSON.stringify(seeded))[0].id, 'seed-1')
  assert.throws(
    () => seeded.addThread({ id: 'seed-1', targetId: 'row:1', targetKind: 'row', author: 'A', text: 'Dup' }),
    RangeError,
  )
  assert.throws(
    () => seeded.replyThread('seed-1', { id: 'sr-1', author: 'A', text: 'Dup reply' }),
    RangeError,
  )
  assert.throws(
    () => createThreadCommentStore(Array.from({ length: MAX_COMMENT_THREADS + 1 }, (_, i) => ({
      targetId: `row:${i}`,
      targetKind: 'row',
      author: 'A',
      text: 'B',
    }))),
    RangeError,
  )
})
