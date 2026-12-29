import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { bindCollectionPreviews, collectionLayouts, collectionStyleConflicts } from '../site/collection-layout.js'

const css = readFileSync(new URL('../site/collection-layout.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '')
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map(([, selector, body]) => [selector.trim(), body])

test('one formula lays out every collection grid, and no other layout or content name exists', () => {
  const tracks = rules.filter(([selector, body]) => /^\.agentic-collection(?![\w-])/u.test(selector) && /grid-template-columns/u.test(body))
  assert.deepEqual(tracks.map(([selector]) => selector), ['.agentic-collection[data-layout="grid"]'])
  const values = name => [...new Set([...css.matchAll(new RegExp(`\\[data-${name}="([^"]+)"\\]`, 'gu'))].map(([, value]) => value))].sort()
  assert.deepEqual(values('layout'), collectionLayouts.map(({ layout }) => layout).sort())
  assert.deepEqual(values('content'), ['media'])
  assert.deepEqual(values('emphasis'), ['soft', 'strong'])
})

test('a host stylesheet that changes the shared grid is reported', () => {
  assert.deepEqual(collectionStyleConflicts(`.host { display: grid; gap: 4px } /* .agentic-collection { gap: 1px } */
    .host .agentic-collection { margin-block: 4px } .agentic-collection-toolbar-header { padding: 0 }`), [])
  assert.deepEqual(collectionStyleConflicts('.host .agentic-collection { gap: 10px }'), ['.host .agentic-collection sets gap'])
  assert.deepEqual(collectionStyleConflicts('.agentic-collection-item[data-content="media"] { aspect-ratio: 1; border-radius: 12px }').length, 2)
  assert.deepEqual(collectionStyleConflicts('.host { --agentic-collection-min-column: 9rem }'), ['.host sets --agentic-collection-min-column'])
  assert.equal(collectionStyleConflicts('@media (width < 400px) { ul[data-layout="grid"] { grid-template-columns: 1fr 1fr } }').length, 1)
})

function grid({ reduced = false, clips = 2 } = {}) {
  let see, motion
  const still = { matches: reduced, addEventListener: (_, listener) => { motion = listener }, removeEventListener() { motion = null } }
  class IntersectionObserver { constructor(callback) { see = callback; this.watched = new Set() } observe(node) { this.watched.add(node) } unobserve(node) { this.watched.delete(node) } disconnect() {} }
  const clip = index => ({ dataset: { agenticPreview: '', src: '/clip/' + index }, on: {}, paused: true, attrs: {},
    getAttribute(name) { return name === 'src' ? this.src ?? null : this.attrs[name] ?? null }, setAttribute(name, value) { this.attrs[name] = value },
    addEventListener(name, listener) { this.on[name] = listener }, removeEventListener(name) { delete this.on[name] },
    play() { this.paused = false; return Promise.resolve() }, pause() { this.paused = true }, remove() { nodes.splice(nodes.indexOf(this), 1) } })
  const nodes = Array.from({ length: clips }, (_, index) => clip(index))
  const host = { ownerDocument: { defaultView: { matchMedia: () => still, IntersectionObserver } }, querySelectorAll: () => nodes }
  return { host, nodes, clip, show: (node, isIntersecting = true) => see([{ target: node, isIntersecting }]), motion: matches => { still.matches = matches; motion() } }
}

test('clips preview by default, only in view, and a person can stop them', () => {
  const page = grid(), [first, second] = page.nodes, states = []
  const previews = bindCollectionPreviews(page.host, { onChange: state => states.push(state) })
  assert.deepEqual([previews.playing, previews.count, first.muted, first.loop, first.playsInline, first.tabIndex], [true, 2, true, true, true, -1])
  assert.equal(first.src, undefined, 'nothing is fetched before a clip is seen')
  page.show(first)
  assert.deepEqual([first.src, first.paused, second.src], ['/clip/0', false, undefined])
  first.on.playing({ currentTarget: first }); assert.equal(first.dataset.agenticPreview, 'ready')
  page.show(first, false); assert.equal(first.paused, true)
  page.show(first); previews.setPlaying(false); assert.equal(first.paused, true)
  page.show(second); assert.equal(second.src, undefined, 'a paused grid fetches nothing')
  page.motion(false); assert.equal(previews.playing, false, 'the system setting does not undo a choice')
  previews.setPlaying(true); assert.deepEqual([first.paused, second.paused], [false, false])
  second.on.error({ currentTarget: second }); assert.deepEqual([page.nodes.length, previews.count, states.at(-1)], [1, 1, { playing: true, count: 1 }])
  page.nodes.splice(0, 1, page.clip(9)); assert.deepEqual(previews.update(), { playing: true, count: 1 }); assert.equal(first.paused, true)
  previews.destroy(); assert.equal(previews.count, 0)
  assert.throws(() => previews.setPlaying('yes'), TypeError)
})

test('clips start paused for a person who prefers less motion', () => {
  const page = grid({ reduced: true, clips: 1 }), previews = bindCollectionPreviews(page.host)
  page.show(page.nodes[0]); assert.deepEqual([previews.playing, page.nodes[0].src], [false, undefined])
  page.motion(false); assert.deepEqual([previews.playing, page.nodes[0].paused], [true, false])
})
