/**
 * Pure ESM document outline, literal find/replace, variable binding, and
 * cross-surface threaded comment primitives.
 */

export const MAX_COMMENT_THREADS = 256
export const MAX_THREAD_REPLIES = 64

const EXCERPT_RADIUS = 24
const DEFAULT_TIMESTAMP = '1970-01-01T00:00:00.000Z'
const TARGET_KIND_RE = /^[a-z][a-zA-Z0-9:_-]{0,47}$/u
const WORD_CHAR_RE = /[\p{L}\p{N}_]/u

function assertString(value, label) {
  if (typeof value !== 'string') throw new TypeError(`${label} must be a string`)
  return value
}

function assertNonEmptyTrimmed(value, label) {
  const trimmed = assertString(value, label).trim()
  if (!trimmed) throw new TypeError(`${label} must be a non-empty string`)
  return trimmed
}

function assertBoolean(value, label) {
  if (typeof value !== 'boolean') throw new TypeError(`${label} must be a boolean`)
  return value
}

function normalizeTimestamp(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_TIMESTAMP
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new RangeError('Timestamp number must be finite')
    return new Date(value).toISOString()
  }
  return assertNonEmptyTrimmed(value, 'Timestamp')
}

function slugifyHeading(text) {
  const plain = text
    .replace(/`+([^`]*?)`+/gu, '$1')
    .replace(/!?\[([^\]]*)\]\([^\n)]*\)/gu, '$1')
    .replace(/(\*\*|__|~~|==)/gu, '')
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
  return plain || 'section'
}

function matchFenceOpen(line) {
  const tickMatch = /^[ \t]{0,3}(`{3,})([^`]*)$/u.exec(line)
  if (tickMatch) return { char: '`', length: tickMatch[1].length }
  const tildeMatch = /^[ \t]{0,3}(~{3,})(.*)$/u.exec(line)
  if (tildeMatch) return { char: '~', length: tildeMatch[1].length }
  return null
}

function isFenceClose(line, fence) {
  const match = /^[ \t]{0,3}(`{3,}|~{3,})[ \t]*$/u.exec(line)
  return Boolean(match && match[1][0] === fence.char && match[1].length >= fence.length)
}

export function extractDocumentOutline(markdown, { maxHeadingLevel = 6 } = {}) {
  assertString(markdown, 'Markdown content')
  if (!Number.isInteger(maxHeadingLevel) || maxHeadingLevel < 1 || maxHeadingLevel > 6) {
    throw new RangeError('maxHeadingLevel must be an integer from 1 to 6')
  }
  const lines = markdown.split(/\r?\n/u)
  const outline = []
  const stack = []
  const usedSlugs = new Set()
  const slugCounts = new Map()
  let activeFence = null

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (activeFence) {
      if (isFenceClose(line, activeFence)) activeFence = null
      continue
    }
    const openedFence = matchFenceOpen(line)
    if (openedFence) {
      activeFence = openedFence
      continue
    }
    const headingMatch = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|[ \t]*)$/u.exec(line)
    if (!headingMatch) continue
    const level = headingMatch[1].length
    if (level > maxHeadingLevel) continue
    const rawBody = (headingMatch[2] ?? '').trim()
    const cleaned = /^[#]+$/u.test(rawBody) ? '' : rawBody.replace(/[ \t]+#+[ \t]*$/u, '').trim()
    const baseSlug = slugifyHeading(cleaned)
    let count = (slugCounts.get(baseSlug) ?? 0) + 1
    let slug = count === 1 ? baseSlug : `${baseSlug}-${count}`
    while (usedSlugs.has(slug)) {
      count += 1
      slug = `${baseSlug}-${count}`
    }
    slugCounts.set(baseSlug, count)
    usedSlugs.add(slug)

    while (stack.length > 0 && stack[stack.length - 1].level >= level) stack.pop()
    const parentId = stack.length > 0 ? stack[stack.length - 1].id : null
    const item = Object.freeze({ id: slug, slug, level, text: cleaned, line: index + 1, parentId })
    outline.push(item)
    stack.push(item)
  }

  return Object.freeze(outline)
}

function escapeRegExp(literal) {
  return literal.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

function charBeforeOffset(text, offset) {
  if (offset <= 0) return ''
  const prev = text.charCodeAt(offset - 1)
  if (prev >= 0xdc00 && prev <= 0xdfff && offset >= 2) {
    const high = text.charCodeAt(offset - 2)
    if (high >= 0xd800 && high <= 0xdbff) return text.slice(offset - 2, offset)
  }
  return text[offset - 1]
}

function charAtOffset(text, offset) {
  if (offset >= text.length) return ''
  const code = text.codePointAt(offset)
  return code === undefined ? '' : String.fromCodePoint(code)
}

function isWordChar(ch) {
  return ch !== '' && WORD_CHAR_RE.test(ch)
}

function buildExcerpt(text, startOffset, endOffset) {
  const from = Math.max(0, startOffset - EXCERPT_RADIUS)
  const to = Math.min(text.length, endOffset + EXCERPT_RADIUS)
  return `${from > 0 ? '…' : ''}${text.slice(from, to).replace(/\r?\n/gu, ' ')}${to < text.length ? '…' : ''}`
}

export function findAndReplaceDocument(
  text,
  query,
  replacement = '',
  { matchCase = false, wholeWord = false, replaceAll = true } = {},
) {
  assertString(text, 'Document text')
  assertString(query, 'Search query')
  assertString(replacement, 'Replacement')
  assertBoolean(matchCase, 'matchCase')
  assertBoolean(wholeWord, 'wholeWord')
  assertBoolean(replaceAll, 'replaceAll')

  if (query.length === 0) {
    return Object.freeze({ nextText: text, matchCount: 0, replacedCount: 0, matches: Object.freeze([]) })
  }

  const matcher = new RegExp(escapeRegExp(query), matchCase ? 'gu' : 'giu')
  const matches = []
  let found
  while ((found = matcher.exec(text)) !== null) {
    const startOffset = found.index
    const endOffset = startOffset + found[0].length
    if (wholeWord && (isWordChar(charBeforeOffset(text, startOffset)) || isWordChar(charAtOffset(text, endOffset)))) {
      continue
    }
    matches.push(Object.freeze({ startOffset, endOffset, excerpt: buildExcerpt(text, startOffset, endOffset) }))
  }

  if (matches.length === 0) {
    return Object.freeze({ nextText: text, matchCount: 0, replacedCount: 0, matches: Object.freeze([]) })
  }

  const targets = replaceAll ? matches : [matches[0]]
  const parts = []
  let cursor = 0
  for (const target of targets) {
    parts.push(text.slice(cursor, target.startOffset), replacement)
    cursor = target.endOffset
  }
  parts.push(text.slice(cursor))

  return Object.freeze({
    nextText: parts.join(''),
    matchCount: matches.length,
    replacedCount: targets.length,
    matches: Object.freeze(matches),
  })
}

function isEscapedAt(source, index) {
  let backslashes = 0
  for (let pos = index - 1; pos >= 0 && source[pos] === '\\'; pos -= 1) backslashes += 1
  return backslashes % 2 === 1
}

function collectFenceRanges(markdown) {
  const ranges = []
  let activeFence = null
  let fenceStart = 0
  let pos = 0

  while (pos <= markdown.length) {
    const nl = markdown.indexOf('\n', pos)
    const lineEnd = nl === -1 ? markdown.length : nl
    const rawLine = markdown.slice(pos, lineEnd)
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (activeFence) {
      if (isFenceClose(line, activeFence)) {
        ranges.push([fenceStart, nl === -1 ? markdown.length : nl + 1])
        activeFence = null
      }
    } else {
      const opened = matchFenceOpen(line)
      if (opened) {
        activeFence = opened
        fenceStart = pos
      }
    }
    pos = nl === -1 ? markdown.length + 1 : nl + 1
  }

  if (activeFence) ranges.push([fenceStart, markdown.length])
  return ranges
}

function bindOutsideCodeSegment(segment, baseOffset, resolveVariable, outParts, bindings) {
  let index = 0
  let plainStart = 0

  while (index < segment.length) {
    if (segment[index] === '`' && !isEscapedAt(segment, index)) {
      let tickLen = 1
      while (index + tickLen < segment.length && segment[index + tickLen] === '`') tickLen += 1
      let scan = index + tickLen
      let closedEnd = -1
      while (scan < segment.length) {
        if (segment[scan] === '\n' && segment[scan + 1] === '\n') break
        if (segment.slice(scan, scan + 4) === '\r\n\r\n') break
        if (segment[scan] === '`') {
          let run = 1
          while (scan + run < segment.length && segment[scan + run] === '`') run += 1
          if (run === tickLen) {
            closedEnd = scan + run
            break
          }
          scan += run
          continue
        }
        scan += 1
      }
      index = closedEnd !== -1 ? closedEnd : index + tickLen
      continue
    }

    if (segment[index] === '{' && segment[index + 1] === '{') {
      const closeIndex = segment.indexOf('}}', index + 2)
      if (closeIndex !== -1) {
        const inner = segment.slice(index + 2, closeIndex)
        if (!/[\r\n{}]/u.test(inner)) {
          const token = inner.trim()
          if (token.length > 0) {
            const raw = segment.slice(index, closeIndex + 2)
            const startOffset = baseOffset + index
            const endOffset = baseOffset + closeIndex + 2
            const candidate = resolveVariable(token)
            const resolved = candidate !== undefined
              && candidate !== null
              && !(typeof candidate === 'number' && Number.isNaN(candidate))
            const value = resolved ? String(candidate) : null
            outParts.push(segment.slice(plainStart, index), resolved ? value : raw)
            bindings.push(Object.freeze({ token, raw, value, resolved, startOffset, endOffset }))
            index = closeIndex + 2
            plainStart = index
            continue
          }
        }
      }
    }

    index += 1
  }

  if (plainStart < segment.length) outParts.push(segment.slice(plainStart))
}

export function bindDocumentVariables(markdown, resolveVariable) {
  assertString(markdown, 'Markdown content')
  if (typeof resolveVariable !== 'function') throw new TypeError('resolveVariable must be a function')

  const fenceRanges = collectFenceRanges(markdown)
  const outParts = []
  const bindings = []
  let cursor = 0

  for (const [fenceStart, fenceEnd] of fenceRanges) {
    if (cursor < fenceStart) {
      bindOutsideCodeSegment(markdown.slice(cursor, fenceStart), cursor, resolveVariable, outParts, bindings)
    }
    outParts.push(markdown.slice(fenceStart, fenceEnd))
    cursor = fenceEnd
  }
  if (cursor < markdown.length) {
    bindOutsideCodeSegment(markdown.slice(cursor), cursor, resolveVariable, outParts, bindings)
  }

  return Object.freeze({ rendered: outParts.join(''), bindings: Object.freeze(bindings) })
}

function normalizeTargetKind(value) {
  const kind = assertNonEmptyTrimmed(value, 'targetKind')
  if (!TARGET_KIND_RE.test(kind)) throw new TypeError(`Invalid targetKind: ${kind}`)
  return kind
}

function freezeReplyRecord(threadId, input, usedReplyIds, nextReplyIndex) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Comment reply must be an object')
  }
  const author = assertNonEmptyTrimmed(input.author, 'Reply author')
  const text = assertNonEmptyTrimmed(input.text, 'Reply text')
  const createdAt = normalizeTimestamp(input.createdAt)
  let id
  if (input.id !== undefined && input.id !== null && input.id !== '') {
    id = assertNonEmptyTrimmed(input.id, 'Reply id')
    if (usedReplyIds.has(id)) throw new RangeError(`Duplicate reply id in thread ${threadId}: ${id}`)
  } else {
    do id = `${threadId}:reply-${nextReplyIndex()}`
    while (usedReplyIds.has(id))
  }
  usedReplyIds.add(id)
  return Object.freeze({ id, author, text, createdAt })
}

function freezeThreadRecord(input, usedThreadIds, nextThreadIndex) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Comment thread must be an object')
  }
  const targetId = assertNonEmptyTrimmed(input.targetId, 'targetId')
  const targetKind = normalizeTargetKind(input.targetKind)
  const quote = input.quote === undefined ? '' : assertString(input.quote, 'quote')
  const author = assertNonEmptyTrimmed(input.author, 'Thread author')
  const text = assertNonEmptyTrimmed(input.text, 'Thread text')
  const createdAt = normalizeTimestamp(input.createdAt)
  const resolved = input.resolved === undefined ? false : assertBoolean(input.resolved, 'resolved')

  let id
  if (input.id !== undefined && input.id !== null && input.id !== '') {
    id = assertNonEmptyTrimmed(input.id, 'Thread id')
    if (usedThreadIds.has(id)) throw new RangeError(`Duplicate comment thread id: ${id}`)
  } else {
    do id = `thread-${nextThreadIndex()}`
    while (usedThreadIds.has(id))
  }
  usedThreadIds.add(id)

  const rawReplies = input.replies === undefined ? [] : input.replies
  if (!Array.isArray(rawReplies)) throw new TypeError('Thread replies must be an array')
  if (rawReplies.length > MAX_THREAD_REPLIES) {
    throw new RangeError(`Comment thread cannot exceed ${MAX_THREAD_REPLIES} replies`)
  }
  let replyCounter = 0
  const usedReplyIds = new Set()
  const replies = Object.freeze(
    rawReplies.map(reply => freezeReplyRecord(id, reply, usedReplyIds, () => ++replyCounter)),
  )

  return Object.freeze({ id, targetId, targetKind, quote, author, text, createdAt, resolved, replies })
}

export function createThreadCommentStore(initialThreads = []) {
  if (!Array.isArray(initialThreads)) throw new TypeError('initialThreads must be an array')
  if (initialThreads.length > MAX_COMMENT_THREADS) {
    throw new RangeError(`Comment store cannot exceed ${MAX_COMMENT_THREADS} threads`)
  }

  let threadCounter = 0
  const nextThreadIndex = () => ++threadCounter
  const usedIds = new Set()
  let snapshot = Object.freeze(initialThreads.map(entry => freezeThreadRecord(entry, usedIds, nextThreadIndex)))

  function addThread(input) {
    if (snapshot.length >= MAX_COMMENT_THREADS) {
      throw new RangeError(`Comment store cannot exceed ${MAX_COMMENT_THREADS} threads`)
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('Comment thread must be an object')
    }
    const activeIds = new Set(snapshot.map(thread => thread.id))
    const created = freezeThreadRecord({ ...input, resolved: false, replies: [] }, activeIds, nextThreadIndex)
    snapshot = Object.freeze([...snapshot, created])
    return created
  }

  function replyThread(threadId, replyInput) {
    const normalizedThreadId = assertNonEmptyTrimmed(threadId, 'threadId')
    const threadIndex = snapshot.findIndex(thread => thread.id === normalizedThreadId)
    if (threadIndex === -1) throw new RangeError(`Unknown comment thread: ${normalizedThreadId}`)
    const current = snapshot[threadIndex]
    if (current.replies.length >= MAX_THREAD_REPLIES) {
      throw new RangeError(`Comment thread cannot exceed ${MAX_THREAD_REPLIES} replies`)
    }
    const usedReplyIds = new Set(current.replies.map(reply => reply.id))
    let replySeq = current.replies.length
    const reply = freezeReplyRecord(current.id, replyInput, usedReplyIds, () => ++replySeq)
    const updated = Object.freeze({ ...current, replies: Object.freeze([...current.replies, reply]) })
    const next = snapshot.slice()
    next[threadIndex] = updated
    snapshot = Object.freeze(next)
    return updated
  }

  function resolveThread(threadId, resolved = true) {
    const normalizedThreadId = assertNonEmptyTrimmed(threadId, 'threadId')
    assertBoolean(resolved, 'resolved')
    const threadIndex = snapshot.findIndex(thread => thread.id === normalizedThreadId)
    if (threadIndex === -1) throw new RangeError(`Unknown comment thread: ${normalizedThreadId}`)
    const current = snapshot[threadIndex]
    if (current.resolved === resolved) return current
    const updated = Object.freeze({ ...current, resolved })
    const next = snapshot.slice()
    next[threadIndex] = updated
    snapshot = Object.freeze(next)
    return updated
  }

  function deleteThread(threadId) {
    const normalizedThreadId = assertNonEmptyTrimmed(threadId, 'threadId')
    const next = snapshot.filter(thread => thread.id !== normalizedThreadId)
    if (next.length === snapshot.length) return false
    snapshot = Object.freeze(next)
    return true
  }

  function getThreadsForTarget(targetId) {
    const normalizedTargetId = assertString(targetId, 'targetId').trim()
    if (!normalizedTargetId) return Object.freeze([])
    return Object.freeze(snapshot.filter(thread => thread.targetId === normalizedTargetId))
  }

  function listThreads({ targetKind, includeResolved = true } = {}) {
    assertBoolean(includeResolved, 'includeResolved')
    const normalizedKind = targetKind === undefined || targetKind === null || targetKind === ''
      ? null
      : normalizeTargetKind(targetKind)
    return Object.freeze(
      snapshot.filter(thread => (normalizedKind === null || thread.targetKind === normalizedKind)
        && (includeResolved || !thread.resolved)),
    )
  }

  function toJSON() {
    return snapshot
  }

  return Object.freeze({
    addThread,
    replyThread,
    resolveThread,
    deleteThread,
    getThreadsForTarget,
    listThreads,
    toJSON,
  })
}
