import assert from 'node:assert/strict'
import test from 'node:test'
import { openTestPage } from './test-page.mjs'

const reviewPage = (t, options = {}) => openTestPage(t, { styles: ['toolbar.css', 'document-review.css'], body: '<div id="bar"></div><article class="agentic-document-page">Closes in <del data-agentic-change="delete">March</del><ins data-agentic-change="insert">April</ins>.</article>', script: `
  import { createReviewBar, describeChange, showReviewChange } from '/document-review.js'
  window.calls = []; window.describeChange = describeChange
  const page = document.querySelector('article')
  window.bar = createReviewBar(document, { onSettle: (...args) => window.calls.push(args), onSelect: index => showReviewChange(page, index), onTrack: on => window.calls.push(['track', on]) })
  document.querySelector('#bar').append(window.bar.element)
  window.bar.update({ tracking: false, changes: [{ kind: 'delete', author: 'Ana', text: '**March**' }, { kind: 'insert', text: 'April' }] })`, ...options })

test('the bar steps through changes and reports decisions without changing anything itself', async t => {
  const page = await reviewPage(t), status = page.locator('.agentic-review-status'), press = name => page.getByRole('button', { name, exact: true }).click(), calls = () => page.evaluate(() => window.calls.splice(0))
  assert.equal(await status.textContent(), '1 of 2: Ana deleted “March”')
  await press('Next')
  assert.equal(await status.textContent(), '2 of 2: Someone added “April”')
  assert.equal(await page.locator('[data-agentic-current]').textContent(), 'April')
  await press('Accept'); await press('Reject all'); await press('Track changes')
  assert.deepEqual(await calls(), [['accept', 1], ['reject'], ['track', true]])
  assert.equal(await page.getByRole('button', { name: 'Track changes' }).getAttribute('aria-pressed'), 'false', 'the host decides')
  await page.evaluate(() => window.bar.update({ changes: [], tracking: true }))
  assert.equal(await status.textContent(), 'No tracked changes')
  assert.equal(await page.getByRole('button').count(), 1)
  assert.equal(await page.evaluate(() => window.describeChange({ kind: 'insert', author: 'Ana', date: 'bad' })), 'Ana added')
})

test('changes read without color, and the page fits a phone', async t => {
  const page = await reviewPage(t, { viewport: { width: 375, height: 700 } }), line = selector => page.locator(selector).evaluate(node => getComputedStyle(node).textDecorationLine)
  assert.deepEqual([await line('ins'), await line('del')], ['underline', 'line-through'])
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
})
