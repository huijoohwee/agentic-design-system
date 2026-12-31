import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { chromium } from 'playwright'
import { createNativeWidgetCard, createWidgetCardRenderer, WIDGET_CARD_CLASSES, WIDGET_CARD_LAYOUTS, widgetCardStyleConflicts } from '../site/widget-card.js'

const css = readFileSync(new URL('../site/widget-card.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//gu, '')
const tree = createWidgetCardRenderer((tag, props, ...children) => ({ tag, props, children: children.filter(child => child != null) }))
const walk = node => typeof node === 'object' ? [node, ...node.children.flatMap(walk)] : []
const find = (root, className) => walk(root).filter(node => String(node.props.className ?? '').split(' ').includes(className))
const text = node => typeof node === 'object' ? node.children.map(text).join('') : String(node)

function documentFixture() {
  return { createElement: tag => ({ tag, attrs: {}, on: {}, children: [], setAttribute(name, value) { this.attrs[name] = value },
    addEventListener(name, listener) { this.on[name] = listener }, append(...nodes) { this.children.push(...nodes) } }) }
}

test('each layout has one drawing, made from the parts of the real card', () => {
  assert.ok(Object.isFrozen(WIDGET_CARD_LAYOUTS) && Object.isFrozen(WIDGET_CARD_CLASSES))
  const slots = Object.fromEntries(WIDGET_CARD_LAYOUTS.map(layout => [layout,
    find(tree.WidgetCardDrawing({ layout }), WIDGET_CARD_CLASSES.slot).map(node => node.props['data-slot'])]))
  assert.deepEqual(slots, { card: ['content', 'media'], probe: ['content', 'output'], choices: ['content', 'output'],
    media: ['media'], video: ['media'], flow: ['content', 'content'] })
  assert.equal(find(tree.WidgetCardDrawing({ layout: 'media' }), WIDGET_CARD_CLASSES.header).length, 1)
  assert.equal(find(tree.WidgetCardDrawing({ layout: 'choices' }), WIDGET_CARD_CLASSES.choices).length, 1)
  assert.equal(text(tree.WidgetCardDrawing({ layout: 'card' })), '/@#+')
  for (const layout of WIDGET_CARD_LAYOUTS) assert.deepEqual([tree.WidgetCardDrawing({ layout }).props.inert, tree.WidgetCardDrawing({ layout }).props['aria-hidden']], ['', 'true'], layout + ' takes no input')
  for (const layout of ['deliverables', '', undefined, 'constructor']) assert.throws(() => tree.WidgetCardDrawing({ layout }), /Unknown widget card layout/)
})

test('a header names the card, keeps host events and refuses host visuals', () => {
  const onPointerDown = () => {}
  const header = tree.WidgetCardHeader({ title: 'Brief', level: 4, dragHandle: true, actions: 'Pin', actionsLabel: 'Card actions', onPointerDown, 'data-node': 'a' })
  assert.deepEqual([header.tag, header.props.className, header.props['data-drag-handle'], header.props['data-node'], header.props.onPointerDown],
    ['header', 'agentic-widget-card-header', 'true', 'a', onPointerDown])
  assert.deepEqual(header.children.map(node => [node.tag, node.props.className]), [['h4', 'agentic-widget-card-title'], ['div', 'agentic-widget-card-actions']])
  assert.deepEqual([header.children[1].props.role, header.children[1].props['aria-label']], ['group', 'Card actions'])
  const editable = { tag: 'input', props: {}, children: [] }
  const edited = tree.WidgetCardHeader({ title: editable })
  assert.deepEqual([edited.children.length, edited.children[0].tag, edited.children[0].children[0]], [1, 'div', editable])
  for (const override of [{ className: 'p-3' }, { style: { height: 20 } }]) {
    assert.throws(() => tree.WidgetCardHeader({ title: 'Brief', ...override }), /consumer visual overrides/)
    assert.throws(() => tree.WidgetCardChoices({ options: [{ id: '1', label: 'One' }], selected: [], ...override }), /consumer visual overrides/)
  }
})

test('choices are numbered, named by their own text and report every change', () => {
  const log = []
  const options = [{ id: 'plan', label: 'Plan' }, { id: 'budget', label: 'Budget' }]
  const other = { selected: true, text: 'Later', onToggle: () => log.push('other'), onInput: value => log.push(value), onCommit: () => log.push('commit') }
  const group = tree.WidgetCardChoices({ options, selected: ['budget'], onToggle: id => log.push(id), other, 'data-host': '1' })
  const inputs = walk(group).filter(node => node.tag === 'input')
  assert.equal(group.props['data-host'], '1')
  assert.deepEqual(inputs.map(node => node.props['aria-label']), [undefined, undefined, undefined, 'Other answer'])
  assert.deepEqual(inputs.map(node => node.props.checked), [false, true, true, undefined])
  assert.equal(text(group), 'Select one or more answers1. Plan2. BudgetOther')
  inputs[0].props.onChange(); inputs[2].props.onChange(); inputs[3].props.onChange({ target: { value: 'Soon' } }); inputs[3].props.onBlur()
  let prevented = 0
  for (const key of ['a', 'Enter']) inputs[3].props.onKeyDown({ key, preventDefault: () => { prevented += 1 } })
  assert.deepEqual([log, prevented], [['plan', 'other', 'Soon', 'commit', 'commit'], 1])
  assert.equal(walk(tree.WidgetCardChoices({ options, selected: new Set() })).filter(node => node.tag === 'input').length, 2)
  for (const invalid of [undefined, [], 'Plan']) assert.throws(() => tree.WidgetCardChoices({ options: invalid, selected: [] }), /require options/)
})

test('native hosts get the same tree, with listeners and literal text', () => {
  const seen = []
  const native = createNativeWidgetCard(documentFixture())
  const group = native.WidgetCardChoices({ options: [{ id: '1', label: '<b>One</b>' }], selected: [], onToggle: id => seen.push(id),
    other: { selected: false, text: 'x', onInput: value => seen.push(value) } })
  const [, first, , written] = group.children
  assert.equal(group.attrs.class, 'agentic-checkbox-group agentic-widget-card-choices')
  assert.deepEqual(first.children[1].children, ['1. ', '<b>One</b>'])
  first.children[0].on.change(); written.on.input({ target: { value: 'typed' } })
  assert.deepEqual([seen, first.children[0].checked, written.value, written.on.change], [['1', 'typed'], false, 'x', undefined])
  const shape = node => typeof node === 'object' ? [node.tag, node.props?.className ?? node.attrs?.class ?? '', node.children.map(shape)] : String(node)
  for (const layout of WIDGET_CARD_LAYOUTS) assert.deepEqual(shape(native.WidgetCardDrawing({ layout })), shape(tree.WidgetCardDrawing({ layout })), layout)
})

test('the root leaves position, size and overflow to the host that moves it', () => {
  // A host may keep its own layout classes in a cascade layer. An unlayered shared rule would always win over those.
  const root = /(?:^|\})\s*:where\(\.agentic-widget-card\) \{([^}]*)\}/u.exec(css)[1]
  assert.doesNotMatch(root, /(?:^|;)\s*(?:position|inset[\w-]*|top|left|z-index|transform|zoom|overflow[\w-]*|opacity|pointer-events|(?:max-)?(?:block|inline)-size|width|height)\s*:/u)
})

test('a host stylesheet that restyles the card is reported, and its one input is not', () => {
  assert.deepEqual(widgetCardStyleConflicts('.host { gap: 4px } .agentic-widget-cards { gap: 1px } .agentic-widget-card { --agentic-widget-card-padding: 6px }'), [])
  assert.deepEqual(widgetCardStyleConflicts('.host .agentic-widget-card-slot { padding: 1px; border-radius: 12px }'),
    ['.host .agentic-widget-card-slot sets padding', '.host .agentic-widget-card-slot sets border-radius'])
  assert.equal(widgetCardStyleConflicts('@media (width < 400px) { :is(.agentic-widget-card, .x) { --agentic-widget-card-padding: 2px; color: red } }').length, 1)
})

test('React reuses the shared renderer and draws nothing of its own', () => {
  const adapter = readFileSync(new URL('../packages/react-widget-card/src/index.tsx', import.meta.url), 'utf8')
  assert.match(adapter, /createWidgetCardRenderer<ReactNode, ReactElement>/u)
  assert.match(adapter, /export const \{ WidgetCardHeader, WidgetCardChoices \} = renderer/u)
  assert.doesNotMatch(adapter, /className|style|<\w+[\s>/][^;]*\/>/u)
})

test('a drawing and a live card share proportions in both themes, and long answers wrap', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const context = await browser.newContext({ viewport: { width: 900, height: 700 } }), page = await context.newPage()
    page.setDefaultTimeout(5000)
    const assets = new Set(['/widget-card.js', '/widget-card.css', '/inline-chip.css', '/vendor/shared-ui-profile.css'])
    const serve = async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="color-scheme" content="light dark">
        <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/inline-chip.css"><link rel="stylesheet" href="/widget-card.css">
        <style>@layer host { .placed { position: absolute; left: 20px; top: 20px; inline-size: 360px; block-size: 203px; overflow: visible } .frame, .media { position: absolute; left: 420px; top: 20px; inline-size: 360px; block-size: 165px } .media { top: 220px } }</style>
        <section class="placed agentic-widget-card" data-surface="group"></section><article class="placed agentic-widget-card agentic-selection-outline"></article><div class="frame"></div><div class="media"></div>
        <script type="module">
          import { createNativeWidgetCard } from '/widget-card.js'
          const { WidgetCardHeader, WidgetCardChoices, WidgetCardDrawing } = createNativeWidgetCard(document)
          const part = (className, data, ...nodes) => { const node = document.createElement('div'); node.className = className; Object.assign(node.dataset, data); node.append(...nodes); return node }
          document.querySelector('article').append(WidgetCardHeader({ title: 'A question with a title that is far too long for one row of the card header', dragHandle: true }),
            part('agentic-widget-card-body', { columns: 'split' },
              part('agentic-widget-card-slot', { slot: 'content' }, WidgetCardChoices({ selected: [], other: { selected: false, text: '' },
                options: [{ id: '1', label: 'An answer that is a whole sentence and has to wrap inside a narrow slot' }] })),
              part('agentic-widget-card-slot', { slot: 'output' })))
          document.querySelector('.frame').append(WidgetCardDrawing({ layout: 'choices' }))
          document.querySelector('.media').append(WidgetCardDrawing({ layout: 'media' }))
          document.body.dataset.ready = 'true'
        </script>` })
      if (!assets.has(path)) return route.abort()
      return route.fulfill({ contentType: path.endsWith('.js') ? 'text/javascript' : 'text/css', body: await readFile(new URL('../site' + path, import.meta.url)) })
    }
    const open = async target => {
      await target.route('http://localhost/**', serve)
      await target.goto('http://localhost/')
      await target.locator('body[data-ready]').waitFor({ state: 'attached' })
    }
    await open(page)
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme })
      const seen = await page.evaluate(() => {
        const box = node => node.getBoundingClientRect(), all = selector => [...document.querySelectorAll(selector)]
        const card = document.querySelector('article'), title = card.querySelector('h3'), [label] = card.querySelectorAll('label')
        const share = root => { const [wide, narrow] = [...root.querySelectorAll('.agentic-widget-card-slot')].map(node => box(node).width); return Math.round(100 * narrow / (wide + narrow)) }
        const radii = new Set(all('.agentic-widget-card, .agentic-widget-card-slot').map(node => getComputedStyle(node).borderTopLeftRadius))
        const inside = all('article *, .frame *').every(node => { const own = box(node), host = box(node.closest('article, .frame')); return node.tagName === 'LEGEND' || own.right <= host.right + .5 })
        const media = box(document.querySelector('.media .agentic-widget-card-slot'))
        const alpha = node => { const [, part = '1'] = /\/ ([\d.]+)\)$/u.exec(getComputedStyle(node).backgroundColor) ?? []; return Number(part) }
        return { media: [media.width, media.height], alpha: [alpha(card), alpha(document.querySelector('[data-surface]'))], left: box(card).left, height: box(card).height, header: box(card.querySelector('header')).height, clipped: title.scrollWidth > title.clientWidth,
          wraps: box(label).height > 20, share: [share(card), share(document.querySelector('.frame'))], radii: radii.size, inside,
          contrast: getComputedStyle(title).color !== getComputedStyle(card).backgroundColor,
          selected: getComputedStyle(card).borderLeftColor === getComputedStyle(card).outlineColor && getComputedStyle(card).borderRightColor !== getComputedStyle(card).outlineColor, legend: box(card.querySelector('legend')).width }
      })
      assert.deepEqual(seen, { media: [344, 111], alpha: [1, .42], left: 20, height: 203, header: 38, clipped: true, wraps: true, share: [seen.share[0], seen.share[0]], radii: 1, inside: true, contrast: true, selected: true, legend: 1 }, colorScheme)
    }
    await page.getByRole('checkbox', { name: '1. An answer that is a whole sentence and has to wrap inside a narrow slot' }).check()
    assert.equal(await page.getByRole('checkbox').count(), 2, 'the drawing adds nothing to the accessibility tree')
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Other answer')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.closest('.frame')), null, 'the drawing takes no focus')

    const touch = await (await browser.newContext({ viewport: { width: 900, height: 700 }, isMobile: true, hasTouch: true })).newPage()
    await open(touch)
    assert.deepEqual(await touch.evaluate(() => {
      const box = node => node.getBoundingClientRect(), slot = document.querySelector('.frame .agentic-widget-card-slot')
      return { header: box(document.querySelector('article header')).height, answer: Math.min(...[...document.querySelectorAll('article label')].map(node => box(node).height)) >= 44,
        fits: [...slot.querySelectorAll('label, input')].every(node => box(node).bottom <= box(slot).bottom) }
    }), { header: 54, answer: true, fits: true }, 'on a touch screen live answers grow to finger size and the drawing still fits its frame')
  } finally {
    await browser.close()
  }
})

test('forced colors keep every stand-in of a drawing visible', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
  try {
    const page = await (await browser.newContext({ forcedColors: 'active' })).newPage()
    page.setDefaultTimeout(5000)
    await page.route('http://localhost/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: `<!doctype html>
        <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/widget-card.css">
        <script type="module">
          import { createNativeWidgetCard, WIDGET_CARD_LAYOUTS } from '/widget-card.js'
          const { WidgetCardDrawing } = createNativeWidgetCard(document)
          document.body.append(...WIDGET_CARD_LAYOUTS.map(layout => WidgetCardDrawing({ layout })))
          document.body.dataset.ready = 'true'
        </script>` })
      return route.fulfill({ contentType: path.endsWith('.js') ? 'text/javascript' : 'text/css', body: await readFile(new URL('../site' + path, import.meta.url)) })
    })
    await page.goto('http://localhost/')
    await page.locator('body[data-ready]').waitFor({ state: 'attached' })
    const seen = await page.evaluate(() => {
      const painted = node => getComputedStyle(node).backgroundColor
      const probe = document.body.appendChild(document.createElement('div'))
      probe.style.background = 'Canvas'
      return ['lines > span', 'play', 'track > span'].map(part => {
        const nodes = [...document.querySelectorAll('.agentic-widget-card-' + part)]
        return [part, nodes.length > 0, nodes.every(node => painted(node) !== painted(probe))]
      })
    })
    assert.deepEqual(seen, [['lines > span', true, true], ['play', true, true], ['track > span', true, true]])
  } finally {
    await browser.close()
  }
})
