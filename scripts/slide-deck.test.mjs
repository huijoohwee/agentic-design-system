import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { openTestPage } from './test-page.mjs'

const slidePage = (t, options = {}) => openTestPage(t, { styles: ['toolbar.css', 'slide-deck.css'], body: '<div id="bar"></div>', script: `
  import { createSlideBar } from '/slide-deck.js'
  window.calls = []
  const call = name => (...args) => window.calls.push([name, ...args])
  window.bar = createSlideBar(document, { onSelect: call('select'), onAction: call('action'), onSetting: call('setting'), onNotes: call('notes'),
    settings: [{ key: 'transition', label: 'Transition', options: [{ value: '', label: 'None' }, { value: 'fade', label: 'Fade' }] }, { key: 'advance', label: 'Advance after (s)' }] })
  document.querySelector('#bar').append(window.bar.element)
  window.bar.update({ current: 1, slides: [{ title: 'One' }, { title: ' Two  words ', hidden: true, notes: 'Say it', settings: { transition: 'spin', advance: '4' } }, {}] })`, ...options })

test('the bar reports what someone asks for and changes nothing itself', async t => {
  const page = await slidePage(t), status = page.locator('.agentic-slide-status'), press = name => page.getByRole('button', { name, exact: true }).click(), calls = () => page.evaluate(() => window.calls.splice(0))
  assert.equal(await status.textContent(), '2 of 3: Two words (hidden)')
  for (const name of ['Previous slide', 'Next slide', 'Duplicate', 'Move earlier', 'Hide slide', 'Delete slide']) await press(name)
  assert.deepEqual(await calls(), [['select', 0], ['select', 2], ['action', 'duplicate', 1], ['action', 'earlier', 1], ['action', 'hide', 1], ['action', 'remove', 1]])
  assert.equal(await status.textContent(), '2 of 3: Two words (hidden)', 'the host decides')
  assert.equal(await page.getByRole('button', { name: 'Hide slide' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await page.getByLabel('Transition').inputValue(), 'spin', 'a value the list lacks stays visible')
  await page.getByLabel('Transition').selectOption('fade')
  await page.getByLabel('Advance after (s)').fill('6'); await page.getByLabel('Advance after (s)').blur()
  assert.deepEqual(await calls(), [['setting', 'transition', 'fade', 1], ['setting', 'advance', '6', 1]])
})

test('notes open on request and stay with the slide they were typed on', async t => {
  const page = await slidePage(t), notes = page.getByLabel('Speaker notes')
  assert.equal(await notes.isVisible(), false)
  await page.getByRole('button', { name: 'Notes' }).click()
  assert.equal(await notes.inputValue(), 'Say it')
  await notes.fill('New words')
  await page.evaluate(() => window.bar.update({ current: 2 }))
  assert.deepEqual(await page.evaluate(() => window.calls), [['notes', 'New words', 1]])
  assert.equal(await notes.inputValue(), '')
})

test('buttons that cannot act are off, and the bar fits a phone', async t => {
  const page = await slidePage(t, { viewport: { width: 375, height: 700 } }), off = () => page.locator('button:disabled').allTextContents()
  await page.evaluate(() => window.bar.update({ slides: [{ title: 'Only' }], current: 9 }))
  assert.deepEqual(await off(), ['Previous slide', 'Next slide', 'Move earlier', 'Move later', 'Delete slide'])
  await page.evaluate(() => window.bar.update({ forward: true }))
  assert.equal(await page.getByRole('button', { name: 'Next slide' }).isEnabled(), true, 'click steps remain on the last slide')
  await page.evaluate(() => window.bar.update({ slides: [] }))
  assert.equal(await page.locator('.agentic-slide-status').textContent(), 'No slides')
  assert.equal(await page.getByRole('button', { name: 'Add slide' }).isEnabled(), true)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
})

test('motion plays by name and stops for people who ask for less', async t => {
  const body = '<div id="bar"></div><p data-agentic-slide-transition="wipe">A</p><p data-agentic-slide-transition="other">B</p><p data-agentic-step-effect="fly-in">C</p><p data-agentic-step-effect="appear">D</p>'
  const names = page => page.locator('p').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).animationName)), page = await slidePage(t, { body })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.deepEqual(await names(page), ['agentic-slide-wipe-left', 'agentic-slide-fade', 'agentic-step-fly-in', 'none'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.deepEqual(await names(page), ['none', 'none', 'none', 'none'])
  const css = readFileSync(new URL('../site/slide-deck.css', import.meta.url), 'utf8')
  for (const [, name] of css.matchAll(/animation-name: ([\w-]+)/g)) assert.ok(css.includes(`@keyframes ${name} `), name)
})

// Chrome without a window stops drawing frames in full screen, so only the last test asks for it.
const openShow = async (t, pages, { full = false } = {}) => {
  const page = await slidePage(t, { script: `
    import { createSlideShow } from '/slide-deck.js'
    ${full ? '' : 'delete Element.prototype.requestFullscreen'}
    const pages = ${JSON.stringify(pages)}
    window.ended = []
    window.show = createSlideShow(document, { count: pages.length, onClose: at => window.ended.push(at), render(slide, step) {
      const element = document.createElement('p')
      element.textContent = 'slide ' + (slide + 1) + ' step ' + Math.min(step, pages[slide].steps ?? 0)
      return { ...pages[slide], element }
    } })
    document.body.append(Object.assign(document.createElement('button'), { id: 'start', textContent: 'Start' }))
    window.start = () => { document.querySelector('#start').focus(); window.show.open(0) }
    ${full ? '' : 'window.start()'}` })
  return { page, shown: () => page.locator('.agentic-slide-show .agentic-slide-stage').textContent(), moves: () => page.locator('.agentic-slide-show .agentic-slide-stage').getAttribute('data-agentic-slide-transition') }
}

test('a show walks through steps and slides, and ends after the last', async t => {
  const { page, shown, moves } = await openShow(t, [{ steps: 2, transition: 'fade' }, { transition: 'wipe' }]), press = key => page.keyboard.press(key)
  assert.deepEqual([await shown(), await moves()], ['slide 1 step 0', 'fade'])
  await press('ArrowRight')
  assert.deepEqual([await shown(), await moves()], ['slide 1 step 1', null], 'a step does not move the slide again')
  await press(' '); await press('PageDown')
  assert.deepEqual([await shown(), await moves()], ['slide 2 step 0', 'wipe'])
  assert.equal(await page.locator('.agentic-slide-show output').textContent(), '2 of 2')
  await press('ArrowLeft')
  assert.equal(await shown(), 'slide 1 step 2', 'going back shows the finished slide')
  await press('Shift+Space')
  assert.equal(await shown(), 'slide 1 step 1')
  await press('End')
  await page.locator('.agentic-slide-show').click()
  await page.waitForFunction(() => window.ended.length === 1)
  assert.deepEqual([await page.evaluate(() => window.ended), await page.locator('dialog').count(), await page.evaluate(() => document.activeElement.id)], [[1], 0, 'start'])
})

test('a timed slide moves on once its steps are shown, and a closed show stops', async t => {
  const { page, shown } = await openShow(t, [{ steps: 1, advance: 0.05 }, { advance: 0.05 }, {}])
  await page.waitForTimeout(150)
  assert.equal(await shown(), 'slide 1 step 0')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('.agentic-slide-show .agentic-slide-stage').textContent === 'slide 3 step 0')
  const box = await page.locator('.agentic-slide-show').boundingBox(), size = await page.evaluate(() => [innerWidth, innerHeight])
  assert.deepEqual([box.width, box.height], size)
  await page.evaluate(() => window.show.close())
  await page.waitForFunction(() => window.ended.length === 1)
  assert.deepEqual(await page.evaluate(() => window.ended), [2])
})

test('the show takes the whole screen, stays above the page, and ends with it', async t => {
  const { page } = await openShow(t, [{}, {}], { full: true })
  const state = () => page.evaluate(async () => { await new Promise(done => setTimeout(done, 150)); const top = document.elementFromPoint(20, 20); return [document.fullscreenElement?.localName ?? '', Boolean(top?.closest('.agentic-slide-show')), window.ended.length] })
  await page.evaluate(() => window.start())
  assert.deepEqual(await state(), ['html', true, 0])
  await page.evaluate(() => document.exitFullscreen())
  assert.deepEqual(await state(), ['', false, 1])
})

test('a crowded panel scrolls instead of squeezing the slide, and a hidden bar is gone', async t => {
  const page = await slidePage(t, { body: '<div id="bar"></div><div style="display: grid; height: 200px; width: 400px; overflow: auto"><figure class="agentic-slide-stage"><svg viewBox="0 0 960 540"></svg></figure><p style="height: 400px"></p></div>' })
  assert.ok(await page.locator('figure').evaluate(node => node.offsetHeight) > 200)
  await page.evaluate(() => { window.bar.element.hidden = true })
  assert.equal(await page.locator('.agentic-slide-bar').isVisible(), false)
})
