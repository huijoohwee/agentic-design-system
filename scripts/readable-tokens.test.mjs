import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildTokenCatalog } from '../site/token-catalog.js'

const read = path => readFileSync(new URL('../site/' + path, import.meta.url), 'utf8')
const profiles = ['shared-ui', 'graph', 'base', 'commerce'].map(id => JSON.parse(read(`tokens/${id}-profile.json`)))
const bindings = new Map([...read('graph-theme.css').split('}')[0].matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map(([, name, value]) => [name, value]))
const { reader } = buildTokenCatalog(profiles, bindings)
const color = (name, theme) => reader.resolve(reader.get('--' + name), theme)

// Tailwind CSS 4.3.3 values for the class names in ui-intent-palette.json.
const TAILWIND = {
  'amber-200': 'oklch(92.4% 0.12 95.746)',
  'amber-400': 'oklch(82.8% 0.189 84.429)',
  'amber-50': 'oklch(98.7% 0.022 95.277)',
  'amber-500': 'oklch(76.9% 0.188 70.08)',
  'amber-800': 'oklch(47.3% 0.137 46.201)',
  'amber-900': 'oklch(41.4% 0.112 45.904)',
  'blue-200': 'oklch(88.2% 0.059 254.128)',
  'blue-400': 'oklch(70.7% 0.165 254.624)',
  'blue-50': 'oklch(97% 0.014 254.604)',
  'blue-500': 'oklch(62.3% 0.214 259.815)',
  'blue-600': 'oklch(54.6% 0.245 262.881)',
  'blue-800': 'oklch(42.4% 0.199 265.638)',
  'blue-900': 'oklch(37.9% 0.146 265.522)',
  'emerald-200': 'oklch(90.5% 0.093 164.15)',
  'emerald-400': 'oklch(76.5% 0.177 163.223)',
  'emerald-50': 'oklch(97.9% 0.021 166.113)',
  'emerald-600': 'oklch(59.6% 0.145 163.225)',
  'emerald-800': 'oklch(43.2% 0.095 166.913)',
  'emerald-900': 'oklch(37.8% 0.077 168.94)',
  'indigo-200': 'oklch(87% 0.065 274.039)',
  'indigo-400': 'oklch(67.3% 0.182 276.935)',
  'indigo-50': 'oklch(96.2% 0.018 272.314)',
  'indigo-600': 'oklch(51.1% 0.262 276.966)',
  'indigo-800': 'oklch(39.8% 0.195 277.366)',
  'indigo-900': 'oklch(35.9% 0.144 278.697)',
  'orange-200': 'oklch(90.1% 0.076 70.697)',
  'orange-50': 'oklch(98% 0.016 73.684)',
  'orange-700': 'oklch(55.3% 0.195 38.402)',
  'orange-800': 'oklch(47% 0.157 37.304)',
  'orange-900': 'oklch(40.8% 0.123 38.172)',
  'purple-200': 'oklch(90.2% 0.063 306.703)',
  'purple-50': 'oklch(97.7% 0.014 308.299)',
  'purple-700': 'oklch(49.6% 0.265 301.924)',
  'purple-800': 'oklch(43.8% 0.218 303.724)',
  'purple-900': 'oklch(38.1% 0.176 304.987)',
  'red-300': 'oklch(80.8% 0.114 19.571)',
  'red-400': 'oklch(70.4% 0.191 22.216)',
  'red-50': 'oklch(97.1% 0.013 17.38)',
  'red-500': 'oklch(63.7% 0.237 25.331)',
  'red-700': 'oklch(50.5% 0.213 27.518)',
  'red-900': 'oklch(39.6% 0.141 25.723)',
  'rose-200': 'oklch(89.2% 0.058 10.001)',
  'rose-50': 'oklch(96.9% 0.015 12.422)',
  'rose-700': 'oklch(51.4% 0.222 16.935)',
  'rose-800': 'oklch(45.5% 0.188 13.697)',
  'rose-900': 'oklch(41% 0.159 10.272)',
  'slate-200': 'oklch(92.9% 0.013 255.508)',
  'slate-300': 'oklch(86.9% 0.022 252.894)',
  'slate-50': 'oklch(98.4% 0.003 247.858)',
  'slate-600': 'oklch(44.6% 0.043 257.281)',
  'slate-800': 'oklch(27.9% 0.041 260.031)',
  'slate-900': 'oklch(20.8% 0.042 265.755)',
}

test('intent and status tokens project the intent palette without a second palette', () => {
  const palette = JSON.parse(read('ui-intent-palette.json'))
  const resolve = (classes, property, dark) => {
    const prefix = `${dark ? 'dark:' : ''}${property}-`
    const [name, alpha] = classes.split(' ').find(item => item.startsWith(prefix)).slice(prefix.length).split('/')
    return alpha ? TAILWIND[name].replace(')', ` / ${alpha / 100})`) : TAILWIND[name]
  }
  const groups = [
    ...Object.entries(palette.intents).map(([id, roles]) => ['intent-' + id, property => roles[property]]),
    ...['lilac', 'pink', 'orange'].map(id => ['status-' + id, () => palette.statuses[id]]),
  ]
  for (const [id, classes] of groups) for (const property of ['text', 'bg', 'border']) {
    for (const theme of ['light', 'dark']) {
      assert.equal(color(`agentic-${id}-${property}`, theme), resolve(classes(property), property, theme === 'dark'), `${id} ${property} ${theme}`)
    }
  }
})

/** Read hex, rgb() and oklch() as sRGB channels plus alpha. */
function channels(value) {
  if (value.startsWith('#')) return [1, 3, 5].map(index => Number.parseInt(value.slice(index, index + 2), 16)).concat(1)
  const [a, b, c, alpha = 1] = value.slice(value.indexOf('(') + 1, -1).split(/[\s,/]+/u).filter(Boolean).map(Number.parseFloat)
  if (value.startsWith('rgb')) return [a, b, c, alpha]
  const x = b * Math.cos(c * Math.PI / 180), y = b * Math.sin(c * Math.PI / 180), light = a / 100
  const l = (light + .3963377774 * x + .2158037573 * y) ** 3
  const m = (light - .1055613458 * x - .0638541728 * y) ** 3
  const s = (light - .0894841775 * x - 1.291485548 * y) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(channel => {
    const linear = Math.min(1, Math.max(0, channel))
    return 255 * (linear <= .0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - .055)
  }).concat(alpha)
}
const blend = (top, base) => top.slice(0, 3).map((channel, index) => channel * top[3] + base[index] * (1 - top[3]))
const luminance = rgb => rgb.map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((total, value, index) => total + value * [.2126, .7152, .0722][index], 0)
function contrast(text, ground, theme) {
  const base = blend(channels(color(ground, theme)), channels(color('panel-bg', theme)))
  const [high, low] = [blend(channels(color(text, theme)), base), base].map(luminance).sort((left, right) => right - left)
  return (high + .05) / (low + .05)
}

const SURFACES = ['kg-panel-bg', 'app-bg', 'island-bg', 'kg-table-header-bg', 'agentic-control-hover-background', 'agentic-control-selected-background']
const COMMERCE = ['commerce-surface', 'commerce-canvas', 'commerce-surface-subtle', 'commerce-accent-soft', 'commerce-active-nav']
const PALETTE = [...['primary', 'success', 'info', 'example', 'neutral', 'warning', 'danger'].map(id => 'intent-' + id), 'status-lilac', 'status-pink', 'status-orange']
const PAIRS = [
  ['agentic-text-subtle', SURFACES, 4.5],
  ['agentic-theme-danger', ['kg-panel-bg', 'island-bg', 'agentic-control-hover-background'], 4.5],
  ['agentic-on-action-solid', ['agentic-action-solid', 'agentic-action-solid-hover'], 4.5],
  // The filled part of a bar and the thumb of a switch must stand out from the unfilled part.
  ...['agentic-action-solid', 'agentic-text-subtle', 'agentic-dashboard-success', 'agentic-dashboard-warning', 'agentic-dashboard-danger'].map(id => [id, ['agentic-control-track'], 3]),
  ['agentic-control-focus', SURFACES, 3],
  ['agentic-theme-control-border', SURFACES, 3],
  ['kg-canvas-edge-stroke-strong', ['app-bg'], 3],
  ...PALETTE.map(id => [`agentic-${id}-text`, [`agentic-${id}-bg`, 'kg-panel-bg'], 4.5]),
]

test('readable roles keep their contrast in light, dark and black', () => {
  for (const theme of ['light', 'dark', 'black']) for (const [text, grounds, minimum] of PAIRS) for (const ground of grounds) {
    const ratio = contrast(text, ground, theme)
    assert.ok(ratio >= minimum, `${text} on ${ground} in ${theme} is ${ratio.toFixed(2)}:1`)
  }
  // Commerce has one theme.
  for (const text of ['commerce-text-muted-strong', 'commerce-action-strong']) for (const ground of COMMERCE) {
    assert.ok(contrast(text, ground, 'light') >= 4.5, `${text} on ${ground}`)
  }
})

test('a themed shadow keeps one geometry, because light-dark() accepts colors only', () => {
  // A browser drops a declaration such as light-dark(0 8px 24px …, …), and the menu or dialog loses its shadow.
  for (const file of ['base-profile.css', 'graph-profile.css', 'commerce-theme.css', 'shared-ui-profile.css']) {
    assert.doesNotMatch(read('vendor/' + file), /light-dark\(\s*(?:0|[\d.]+(?:px|rem|em))\s/u, file)
  }
  assert.match(read('vendor/base-profile.css'), /--agentic-base-shadow-overlay: 0 8px 24px light-dark\(rgba\([^)]+\), rgba\([^)]+\)\);/u)
  for (const file of ['dialog-shell.css', 'vendor/shared-ui-profile.css']) assert.match(read(file), /box-shadow: var\(--agentic-overlay-shadow\);/u, file)
})

test('every dashboard accent reaches its card, and shared styles read registered names', () => {
  const css = read('vendor/shared-ui-profile.css')
  for (const id of ['primary', 'secondary', 'success', 'warning', 'danger', 'neutral', 'orange', 'pink']) {
    assert.ok(css.includes(`.agentic-dashboard-card[data-accent="${id}"] { --agentic-dashboard-accent: var(--agentic-dashboard-${id}); }`), id)
  }
  for (const name of ['--agentic-color-border', '--agentic-font-size-small', '--agentic-focus-ring-color']) {
    for (const file of ['vendor/shared-ui-profile.css', 'rich-text.css', 'popover-surface.css', 'viewer-surface.css']) assert.ok(!read(file).includes(name), `${file} reads ${name}`)
  }
})

test('plain table rows reach the shared height without fixing it, so dense host tables stay dense', () => {
  const rule = /:where\(table\[data-agentic-table-fit\] > tbody > tr > :is\(td, th\)[^{]*\{([^}]*)\}/u.exec(read('collection-layout.css'))?.[1] ?? ''
  assert.match(rule, /padding-block: calc\(\(var\(--agentic-row-height\) - var\(--agentic-line-height-body\) - var\(--agentic-control-border-width\)\) \/ 2\)/u)
  assert.doesNotMatch(rule, /(?:block-size|height)\s*:/u)
})

test('the shared profile keeps one token per line, inside the 600-line limit of the repositories that copy it', () => {
  const lines = read('tokens/shared-ui-profile.json').trimEnd().split('\n')
  const { tokens } = JSON.parse(lines.join('\n'))
  assert.equal(lines.filter(line => line.startsWith('    {"key": ')).length, tokens.length)
  assert.ok(lines.length <= 600)
})
