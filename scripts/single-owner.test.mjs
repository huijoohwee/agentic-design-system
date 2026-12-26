import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import test from 'node:test'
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
  const previews = read('registry-previews.js')
  const names = [...previews.matchAll(/\{ name: "([^"]+)", entry: "([^"]+)"/gu)]
  assert.ok(names.length > 0)
  assert.deepEqual(duplicates(names.map(([, name]) => name)), [])
  for (const [, name, entry] of names) assert.ok(exports['./' + entry], `${name} names a missing export`)
  // Each React binding is listed once, beside the one preview that shows it.
  const sources = readdirSync(new URL('../packages/', import.meta.url), { recursive: true }).filter(path => /\.tsx?$/u.test(path) && !/node_modules/u.test(path))
    .map(path => readFileSync(new URL('../packages/' + path, import.meta.url), 'utf8')).join('\n')
  const bindings = [...previews.matchAll(/ react: \[([^\]]+)\]/gu)].flatMap(([, list]) => JSON.parse(`[${list}]`))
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
