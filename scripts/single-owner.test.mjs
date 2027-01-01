import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import test from 'node:test'
import { COMPONENT_RECORDS } from '../site/component-catalog.js'
import { PREVIEWS } from '../site/registry-previews.js'
import { SECTION_ROUTES } from '../site/registry-query.js'
import { buildTokenCatalog, TOKEN_CATEGORIES } from '../site/token-catalog.js'

const site = new URL('../site/', import.meta.url)
const read = path => readFileSync(new URL(path, site), 'utf8')
const withoutComments = css => css.replace(/\/\*[\s\S]*?\*\//gu, '')
const duplicates = values => [...new Set(values.filter((value, index) => values.indexOf(value) !== index))]
const profiles = ['shared-ui', 'graph', 'base', 'commerce'].map(id => JSON.parse(read(`tokens/${id}-profile.json`)))

/** List every style rule as its at-rule context plus its normalized selector. */
function selectors(css, context = '') {
  const rows = []
  let index = 0
  while (index < css.length) {
    const open = css.indexOf('{', index)
    if (open < 0) break
    let depth = 1, end = open + 1
    while (depth && end < css.length) { depth += (css[end] === '{') - (css[end] === '}'); end += 1 }
    const selector = css.slice(index, open).split(';').at(-1).replace(/\s+/gu, ' ').trim()
    if (/^@(?:media|supports|container|layer)/u.test(selector)) rows.push(...selectors(css.slice(open + 1, end - 1), `${context}${selector} `))
    else if (!selector.startsWith('@')) rows.push(context + selector)
    index = end
  }
  return rows
}

/** Follow the page's own links and imports to every local file it loads. */
function pageFiles() {
  const found = new Set(), queue = []
  const add = (path, from = '') => {
    assert.doesNotMatch(path, /[?#]/u, `${from} pins a stale copy with ${path}`)
    const url = new URL(path, new URL(from, 'site:///'))
    const file = url.pathname.slice(1)
    if (!found.has(file)) { found.add(file); queue.push(file) }
  }
  for (const [, path] of read('index.html').matchAll(/<(?:link|script|img)\b[^>]*\b(?:href|src)="(\.\/[^"]+)"/gu)) add(path)
  while (queue.length) {
    const file = queue.shift()
    if (/\.css$/u.test(file)) for (const [, path] of withoutComments(read(file)).matchAll(/@import\s+["']([^"']+)["']/gu)) add(path, file)
    if (/\.m?js$/u.test(file)) for (const [, path] of read(file).matchAll(/^(?:import|export)\s[^'"=]*["'](\.{1,2}\/[^"'\s]+)["']/gmu)) add(path, file)
  }
  return found
}

test('the shared profile alone owns menu spacing', () => {
  assert.match(read('index.html'), /<nav id="catalog-navigation" class="agentic-menu-items"/u)
  for (const file of pageFiles()) {
    if (!file.endsWith('.css') || file === 'vendor/shared-ui-profile.css') continue
    const css = withoutComments(read(file))
    assert.doesNotMatch(css, /--agentic-menu-gap\s*:/u, file)
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
      if (selector.split(',').some(part => /(?:#catalog-navigation|\.agentic-menu(?:-items)?)(?::not\(\[hidden\]\))?\s*$/u.test(part))) {
        assert.doesNotMatch(body, /(?:^|;)\s*(?:(?:row-|column-)?gap|grid-gap)\s*:/u, file + selector)
      }
    }
  }
})

test('each shared selector has one rule across the hand-written stylesheets', () => {
  // graph-theme.css is the one adapter allowed to extend a rule: it maps product inputs onto the hover panel.
  const files = readdirSync(site).filter(name => name.endsWith('.css') && name !== 'graph-theme.css')
  const rules = files.flatMap(name => selectors(withoutComments(read(name)))).filter(selector => !/(?::root|:host)[^ ]*$/u.test(selector))
  assert.deepEqual(duplicates(rules), [])
})

test('each package entry has one source, and every source exists', () => {
  const { exports } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
  const targets = Object.entries(exports).map(([entry, value]) => [entry, typeof value === 'string' ? value : value.import])
  for (const [entry, path] of targets) assert.ok(existsSync(new URL('../' + path, import.meta.url)), `${entry} has no source`)
  // Graph imports both names of this stylesheet. Do not add another alias.
  const aliased = targets.filter(([entry]) => entry !== './panel-tab-layout.css').map(([, path]) => path)
  assert.deepEqual(duplicates(aliased), [])
})

// Commerce ships these files as they are and refuses one with more than 600 lines.
test('every site file stays within the line limit that consumers apply', () => {
  const files = readdirSync(site, { recursive: true }).filter(path => /\.(?:css|html|js|json|md|mjs|ts)$/u.test(path))
  assert.ok(files.includes('registry-previews.js'))
  for (const file of files) assert.ok(read(file).replace(/\n$/u, '').split('\n').length <= 600, `${file} has more than 600 lines`)
})

// Every product loads this one stylesheet, and Sheets keeps it in an offline install with a fixed budget.
test('the stylesheet that every product loads stays small', () => {
  const css = read('vendor/shared-ui-profile.css')
  assert.ok(Buffer.byteLength(css) <= 36000, `${Buffer.byteLength(css)} bytes. Keep rules that only some products need in their component's own stylesheet.`)
  assert.equal(css.match(/\/\*/gu).length, 1, 'only the provenance header')
})

test('the page loads each stylesheet once and never adds one at runtime', () => {
  const links = [...read('index.html').matchAll(/rel="stylesheet" href="([^"]+)"/gu)].map(([, path]) => path)
  assert.deepEqual(duplicates(links), [])
  for (const file of ['app.js', 'registry-previews.js', 'theme.js']) {
    assert.doesNotMatch(read(file), /createElement\(["']link["']\)|el\(["']link["']|rel\s*[:=]\s*["']stylesheet|innerHTML/u, file)
  }
})

test('the offline list is exactly what the page loads', () => {
  const source = /const CORE_FILES = (\[[\s\S]*?\]);/u.exec(read('sw.js'))[1]
  const cached = [...source.matchAll(/"\.\/([^"]*)"/gu)].map(([, path]) => path)
  assert.deepEqual(duplicates(cached), [])
  const loaded = pageFiles()
  for (const profile of profiles) loaded.add(`tokens/${profile.id}-profile.json`)
  for (const path of ['', 'catalog.json', 'THIRD-PARTY-NOTICES.txt']) loaded.add(path)
  assert.deepEqual([...cached].sort(), [...loaded].sort())
})

test('each token and section appears once in the catalog', () => {
  const { sections, reader } = buildTokenCatalog(profiles)
  const placed = sections.flatMap(section => section.groups.flatMap(group => group.tokens.map(token => token.cssVar)))
  const owned = profiles.flatMap(profile => profile.tokens.map(token => token.cssVar))
  assert.deepEqual([...placed].sort(), [...owned].sort())
  const place = variable => reader.category(reader.get(variable))
  assert.equal(place('--kg-text-primary'), 'colors')
  assert.equal(place('--kg-text-base'), 'typography')
  assert.equal(place('--kg-control-height'), 'sizing')
  assert.equal(place('--kg-motion-fast'), 'motion')
  assert.equal(place('--island-shadow'), 'shadows')
  assert.equal(reader.resolve(reader.get('--divider-color'), 'black'), '#404040')
  const bound = buildTokenCatalog(profiles, new Map([['--agentic-theme-panel-bg', 'var(--kg-panel-bg)']])).reader
  assert.equal(bound.describe(bound.get('--agentic-panel-background'), 'dark'), 'kg-panel-bg')
  assert.equal(bound.resolve(bound.get('--agentic-panel-background'), 'light'), '#ffffff')

  const html = read('index.html')
  const ids = [...html.matchAll(/\bid="([^"]+)"/gu)].map(([, id]) => id)
  assert.deepEqual(duplicates(ids), [])
  const pages = [...[...html.matchAll(/<article\b[^>]*\bid="([^"]+)"/gu)].map(([, id]) => id), ...TOKEN_CATEGORIES.map(({ id }) => id)]
  assert.deepEqual([...pages].sort(), SECTION_ROUTES.map(route => route.id).sort())
})

test('each component preview has one entry backed by a public export', () => {
  const { exports } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
  assert.ok(COMPONENT_RECORDS.length > 0)
  for (const field of ['name', 'id']) assert.deepEqual(duplicates(COMPONENT_RECORDS.map(component => component[field])), [])
  for (const { name, entry } of COMPONENT_RECORDS) assert.ok(exports['./' + entry], `${name} names a missing export`)
  assert.deepEqual(Object.keys(PREVIEWS).sort(), COMPONENT_RECORDS.map(({ name }) => name).sort())
  // Each React binding is listed once, beside the one preview that shows it.
  const sources = readdirSync(new URL('../packages/', import.meta.url), { recursive: true }).filter(path => /\.tsx?$/u.test(path) && !/node_modules/u.test(path))
    .map(path => readFileSync(new URL('../packages/' + path, import.meta.url), 'utf8')).join('\n')
  const bindings = COMPONENT_RECORDS.flatMap(({ react }) => react)
  assert.ok(bindings.length > 0)
  assert.deepEqual(duplicates(bindings), [])
  for (const name of bindings) assert.match(sources, new RegExp(`export (?:(?:const|function) (?:\\{[^}]*)?|\\{[^}]*)\\b${name}\\b`, 'u'), `${name} is not a React export`)
})

test('the local server serves every page file and keeps no copy of the list', async t => {
  const source = readFileSync(new URL('./dev.mjs', import.meta.url), 'utf8')
  assert.match(source, /if \(!\(await publicFiles\(\)\)\.has\(relativePath\)\) return null;/)
  const server = spawn(process.execPath, [new URL('./dev.mjs', import.meta.url).pathname, '--port=0'], { stdio: ['ignore', 'pipe', 'inherit'] })
  t.after(() => server.kill('SIGTERM'))
  const origin = await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.once('exit', code => reject(new Error(`Server exited: ${code}`)))
    server.stdout.on('data', chunk => { const url = /http:\/\/127\.0\.0\.1:\d+\//u.exec(chunk); if (url) resolve(url[0]) })
  })
  for (const file of pageFiles()) assert.equal((await fetch(origin + file)).status, 200, file)
  assert.equal((await fetch(origin + '../package.json')).status, 404)
})

test('every test file sits where the release check runs it', () => {
  const root = new URL('../', import.meta.url)
  const stray = readdirSync(root, { recursive: true }).filter(path => /\.test\.m?js$/u.test(path)
    && !/^(?:node_modules|\.git)[\\/]/u.test(path) && !/^scripts[\\/][^\\/]+$/u.test(path))
  assert.deepEqual(stray, [])
})

/* Variant guards. Each check returns the problems it finds, so a fixture can prove that it rejects a bad stylesheet. */
const sharedTokens = new Map(profiles[0].tokens.map(token => [token.cssVar, token]))
const catalog = buildTokenCatalog(profiles, new Map([...read('graph-theme.css').split('}')[0].matchAll(/(--[\w-]+):\s*([^;]+);/gu)].map(([, name, value]) => [name, value]))).reader
const stylesheets = [...readdirSync(site).filter(name => name.endsWith('.css')), 'vendor/shared-ui-profile.css']
// The host may set these. Nothing here gives them a value, so each read needs a fallback.
const HOST_INPUTS = new Set(['--agentic-table-frame-max-block-size', '--agentic-table-content-size', '--agentic-inspector-max-block-size',
  '--agentic-floating-panel-bottom-offset', '--kg-source-feature-color', '--agentic-section-offset', '--agentic-dashboard-top-inset', '--agentic-base-dashboard-column-width',
  '--agentic-widget-card-padding', '--agentic-document-page-width'])
// Color data and the dimmed backdrop are not theme roles.
const LITERAL_COLORS = { 'rich-text.css': /^\.agentic-color-spectrum/u, 'dialog-shell.css': /::backdrop$/u }
const compact = value => value.toLowerCase().replace(/\s+/gu, '').replace(/(^|[(,/])0(?=\.)/gu, '$1')

function variableReads(css) {
  return [...css.matchAll(/var\((--[\w-]+)/gu)].map(match => {
    let depth = 0, end = match.index + 3
    do { depth += (css[end] === '(') - (css[end] === ')'); end += 1 } while (depth)
    const rest = css.slice(match.index + match[0].length, end - 1).trim()
    return { name: match[1], fallback: rest.startsWith(',') ? rest.slice(1).trim() : null }
  })
}
const typography = withoutComments(read('vendor/typography.css'))
const handWritten = name => name === 'vendor/shared-ui-profile.css' ? withoutComments(read(name)).replace(typography, '') : withoutComments(read(name))
const rulesOf = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/gu)].map(([, selector, body]) => [selector.trim(), body])

function fallbackProblems(css) {
  return variableReads(css).flatMap(({ name, fallback }) => {
    if (fallback === null) return []
    if (sharedTokens.has(name)) return [`${name} already has one value; remove its fallback ${fallback}`]
    const token = catalog.get(name)
    const keyword = /^(?:var\(|[a-z]+$)/iu.test(fallback)
    return token && !keyword && compact(fallback) !== compact(catalog.resolve(token, 'light')) ? [`${name} falls back to a second value ${fallback}`] : []
  })
}
function unsetProblems(css, set) {
  return variableReads(css).filter(({ name }) => !set.has(name) && !HOST_INPUTS.has(name)).map(({ name }) => `${name} is read but never set`)
}
function colorProblems(css, allowed = /(?!)/u) {
  return rulesOf(css).filter(([selector, body]) => !allowed.test(selector) && /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/iu.test(body))
    .map(([selector]) => `${selector} writes a color instead of a token`)
}
function focusProblems(css) {
  const ring = /outline(?:-color)?:\s*[^;]*?(?:var\(--agentic-control-focus\)|var\(--agentic-control-active-border-color\)|\bnone\b)/u
  return rulesOf(css).filter(([selector, body]) => /:focus-visible/u.test(selector) && !/\[aria-(?:current|selected)/u.test(selector) && /outline(?:-color)?:/u.test(body) && !ring.test(body))
    .map(([selector]) => `${selector} draws its own focus ring`)
}

test('no stylesheet restates, replaces or bypasses a registered value', () => {
  const source = [...stylesheets, 'vendor/graph-profile.css', 'vendor/commerce-theme.css', 'vendor/base-profile.css'].map(name => withoutComments(read(name))).join('\n')
  const scripts = readdirSync(site).filter(name => /\.m?js$/u.test(name)).map(read).join('\n')
  const set = new Set([...source.matchAll(/(--[\w-]+)\s*:/gu), ...scripts.matchAll(/["'`](--[\w-]+)/gu)].map(([, name]) => name))
  for (const name of stylesheets) {
    const css = handWritten(name)
    assert.deepEqual(fallbackProblems(css), [], name)
    assert.deepEqual(unsetProblems(css, set), [], name)
    assert.deepEqual(focusProblems(css), [], name)
    // The generated profile holds token values, and its validator checks them.
    if (name !== 'vendor/shared-ui-profile.css') assert.deepEqual(colorProblems(css, LITERAL_COLORS[name]), [], name)
  }
  assert.equal(fallbackProblems('a { border-radius: var(--agentic-control-radius, .25rem); }').length, 1)
  assert.equal(fallbackProblems('a { font-size: var(--kg-text-xs, 13px); }').length, 1)
  assert.equal(fallbackProblems('a { font-size: var(--kg-text-xs, .75rem); color: var(--kg-text-primary, CanvasText); }').length, 0)
  assert.equal(unsetProblems('a { color: var(--agentic-theme-dangr, red); }', set).length, 1)
  assert.equal(colorProblems('a { color: #b91c1c; }').length, 1)
  assert.equal(focusProblems('a:focus-visible { outline: 2px solid Highlight; }').length, 1)
})

test('Base data views and shared surfaces cannot drift apart', () => {
  const pairs = { border: 'kg-border', 'text-primary': 'kg-text-primary', 'text-secondary': 'kg-text-secondary', 'text-tertiary': 'kg-text-tertiary',
    surface: 'kg-panel-bg', 'table-header-bg': 'kg-table-header-bg', selected: 'kg-table-row-selected-bg', accent: 'kg-accent', 'row-hover': 'agentic-control-hover-background' }
  for (const [base, shared] of Object.entries(pairs)) for (const theme of ['light', 'dark', 'black']) {
    const value = name => compact(catalog.resolve(catalog.get('--' + name), theme))
    assert.equal(value('agentic-base-' + base), value(shared), `${base} in ${theme}`)
  }
})

test('each component has one guide and one usage, and only here', () => {
  for (const { name, guide, usage } of COMPONENT_RECORDS) {
    assert.deepEqual(Object.keys(guide), ['provide', 'prefer', 'avoid'], name)
    assert.equal(Boolean(usage.module), !usage.apply, `${name} says either what to import or how to apply it`)
  }
  const guides = COMPONENT_RECORDS.flatMap(({ guide }) => Object.values(guide))
  for (const text of guides) assert.match(text, /^[A-Z].*\.$/u)
  assert.deepEqual(duplicates(guides), [])
  for (const file of ['registry-previews.js', 'registry-query.js']) assert.doesNotMatch(read(file), /\b(?:guide|provide|prefer|avoid|terms|usage):/u, file)
})

/** Each mechanism has one implementation. A second one is a variant, even when it looks the same today. */
const MECHANISMS = [
  ['drawing an icon', /createElementNS\([^)]*['"]svg['"]\)/u, ['toolbar-icons.js']],
  ['opening a modal dialog', /\.showModal\(/u, ['dialog-shell.js', 'react-panels/src/DialogShell.tsx']],
  ['dialog markup', /agentic-dialog-shell__/u, ['dialog-shell.js', 'dialog-shell.css']],
  ['a color palette surface', /className\s*=\s*\{?['"`]agentic-color-palette/u, ['color.js', 'react-rich-text/src/index.tsx']],
  ['dragging an edge', /(?:col|row)-resize\b/u, ['collection-layout.css']],
  ['replacing the context menu', /addEventListener\(['"]contextmenu['"]/u, ['command-menu.js']],
  ['a tab list', /setAttribute\('role', 'tablist'\)|role="tablist"/u, ['floating-panel.js', 'react-panels/src/FloatingPanelTabs.tsx']],
  ['the look of a tracked change', /\[data-agentic-change[=\]]/u, ['document-review.js', 'document-review.css']],
  ['how slides and click steps move', /\[data-agentic-(?:slide-transition|step-effect)[=\]]/u, ['slide-deck.css']],
  ['a menu popup', /setAttribute\('role', 'menu'\)/u, ['command-menu.js', 'native-select.js']],
]
function mechanismProblems(files) {
  return MECHANISMS.flatMap(([name, pattern, owners]) => files.filter(([path, text]) => pattern.test(text) && !owners.includes(path)).map(([path]) => `${path} repeats ${name}`))
}

test('each shared mechanism has one implementation, and a second one fails', () => {
  const packages = new URL('../packages/', import.meta.url)
  const files = [...readdirSync(site).filter(name => /\.(?:m?js|css)$/u.test(name) && !/^(?:app|registry-previews|component-catalog)\.js$/u.test(name)).map(name => [name, read(name)]),
    ...readdirSync(packages, { recursive: true }).filter(path => /\.tsx?$/u.test(path) && !/node_modules/u.test(path)).map(path => [path, readFileSync(new URL(path, packages), 'utf8')])]
  assert.deepEqual(mechanismProblems(files), [])
  for (const [name, pattern, owners] of MECHANISMS) assert.ok(files.some(([path, text]) => owners.includes(path) && pattern.test(text)), `nothing owns ${name}`)
  assert.deepEqual(mechanismProblems([['copy.js', "host.addEventListener('contextmenu', open); dialog.showModal()"]]), ['copy.js repeats opening a modal dialog', 'copy.js repeats replacing the context menu'])
})

test('a common name leads to one component, so nobody has to build a second', () => {
  const names = COMPONENT_RECORDS.flatMap(({ name, terms }) => [name.toLowerCase(), ...terms])
  for (const { name, terms } of COMPONENT_RECORDS) assert.ok(terms.length > 0, `${name} has no common name`)
  for (const name of names) assert.equal(name, name.trim().toLowerCase())
  assert.deepEqual(duplicates(names), [])
})

test('one rule decides what happens when a value is refused', () => {
  const packages = new URL('../packages/', import.meta.url)
  const sources = [...readdirSync(site).filter(name => /\.m?js$/u.test(name)).map(name => [name, read(name)]),
    ...readdirSync(packages, { recursive: true }).filter(name => /\.tsx?$/u.test(name)).map(name => [name, readFileSync(new URL(name, packages), 'utf8')])]
  const own = sources.filter(([, source]) => /addEventListener\(['"]invalid|\bonInvalid\b/u.test(source)).map(([name]) => name)
  assert.deepEqual(own, ['dropdown-menu.js'])
})
