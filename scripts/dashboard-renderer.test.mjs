import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDashboardRenderer, createNativeDashboard } from '../site/dashboard.mjs';

const tree = createDashboardRenderer((tag, props, ...children) => ({ tag, props, children: children.filter(item => item != null) }));

test('Mission shell preserves slot ordering, optional regions and widget attributes', () => {
  const props = { beforeHeader: 'toolbar', title: 'Mission', hero: 'series', observation: 'Partial trace', overview: 'cards',
    insights: 'insights', metrics: 'count', sections: 'spans', children: 'footer', metricsAttributes: { 'data-widget': 'count' },
    sectionsAttributes: { 'data-widget': 'spans' }, 'data-source': 'fixture' };
  const shell = tree.DashboardCanvasLayout(props);
  const [toolbar, header, observation, overview, insights, metrics, sections, footer] = shell.children;
  assert.equal(shell.props['aria-label'], 'Dashboard content');
  assert.equal(shell.props['data-source'], 'fixture');
  assert.equal(shell.props['data-agentic-base-dashboard-layout'], 'true');
  assert.deepEqual([toolbar, header.children[1].children[0], observation.children[0], overview.children[0], insights,
    metrics.props['data-widget'], sections.props['data-widget'], footer], ['toolbar','series','Partial trace','cards','insights','count','spans','footer']);
  assert.equal(tree.DashboardCanvasLayout({title:'Ticket'}).children.length, 1);
});

test('Mission card content, keys and actions remain host supplied', () => {
  const eventTarget = {};
  const [list] = tree.DashboardCardGrid({ ariaLabel:'Evidence', cards:[{
    id:'observe', accent:'success', title:'Evaluation', actions:eventTarget,
  }] }).children;
  const [card] = list.children;
  assert.equal(list.props['data-columns'],3);
  assert.equal(card.props.key,'observe');
  assert.equal(card.props['data-accent'],'success');
  assert.deepEqual(card.children.map(node=>node.tag),['h3','div']);
  assert.equal(card.children[1].children[0],eventTarget);
});

test('dashboard disclosure reuses the minimized panel height and rejects local chrome', () => {
  const css = readFileSync(new URL('../site/floating-panel.css', import.meta.url), 'utf8');
  assert.match(css, /\.agentic-base-floating-panel\[data-agentic-base-panel-minimized="true"\] \{\s*block-size: var\(--agentic-toolbar-height\);/);
  assert.match(css, /\.agentic-panel-surface\.agentic-panel-disclosure \{\s*padding: 0;\s*\}/);
  assert.match(css, /\.agentic-panel-disclosure:not\(\[open\]\) \{\s*block-size: var\(--agentic-toolbar-height\); min-block-size: var\(--agentic-toolbar-height\); max-block-size: var\(--agentic-toolbar-height\);/);
  assert.match(css, /:is\(\.agentic-base-floating-panel-inner, \.agentic-panel-disclosure\) > \.agentic-panel-body/);
  const disclosure = tree.DashboardPrimitive({
    kind: 'disclosure', title: 'Markdown dashboard', ariaLabel: 'Create Markdown dashboard', children: 'form', 'data-kg-dashboard': '1',
  });
  assert.equal(disclosure.tag, 'details');
  assert.equal(disclosure.props.className, 'agentic-panel-surface agentic-panel-disclosure');
  assert.equal(disclosure.props['aria-label'], 'Create Markdown dashboard');
  assert.equal(disclosure.props['data-dashboard-primitive'], 'disclosure');
  assert.equal(disclosure.props['data-kg-dashboard'], '1');
  assert.equal(disclosure.props.open, undefined);
  assert.equal(disclosure.props.id, 'markdown-dashboard');
  assert.equal(disclosure.props['data-selection-target'], 'markdown-dashboard');
  assert.equal(disclosure.children[0].props['data-selection-target'], undefined);
  assert.equal(disclosure.children[1].props['data-selection-target'], undefined);
  assert.equal(disclosure.children[0].props.className, 'agentic-panel-header');
  assert.equal(disclosure.children[0].children[0].tag, 'h2');
  assert.equal(disclosure.children[0].children[0].props.className, 'agentic-panel-title');
  assert.equal(disclosure.children[0].children[0].children[0], 'Markdown dashboard');
  const actions = disclosure.children[0].children[1];
  assert.equal(actions.props.className, 'agentic-heading-actions');
  assert.equal(actions.children[0].props.className, 'agentic-heading-action');
  assert.equal(actions.children[0].props.href, '#markdown-dashboard');
  assert.equal(actions.children[0].props['aria-label'], 'Permalink');
  assert.equal(actions.children[1].props.className, undefined);
  assert.equal(actions.children[1].props['data-agentic-disclosure-chevron'], '');
  assert.match(css, /font: var\(--agentic-heading-weight, 600\)/);
  assert.match(css, /\.agentic-panel-disclosure > summary\.agentic-panel-header > \.agentic-heading-actions \{ margin-inline-start: auto; \}/);
  assert.match(css, /\.agentic-panel-card \{[^}]*border: var\(--agentic-panel-border\)/s);
  assert.doesNotMatch(css, /\.agentic-panel-card\.agentic-selection-outline/);
  const profile = readFileSync(new URL('../site/vendor/shared-ui-profile.css', import.meta.url), 'utf8');
  assert.match(profile, /\.agentic-selection-outline \{\n  outline: 1px solid var\(--agentic-control-selected-foreground\);\n  outline-offset: 0;\n  border-inline-start-color: var\(--agentic-control-selected-foreground\);\n\}/);
  assert.doesNotMatch(profile, /--agentic-control-selection-width/);
  assert.match(css, /\[data-agentic-selected="true"\] > \.agentic-selection-toolbar \{ display: flex; \}/);
  const sections = readFileSync(new URL('../site/panel-section.css', import.meta.url), 'utf8');
  assert.match(sections, /inline-size: var\(--agentic-heading-action-size\)/);
  assert.equal(disclosure.children[1].props.className, 'agentic-panel-body');
  assert.equal(disclosure.children[1].children[0], 'form');
  const opened = tree.DashboardPrimitive({ kind: 'disclosure', title: 'Rows and columns', open: true, onToggle() {} });
  assert.equal(opened.props.open, true);
  assert.equal(typeof opened.props.onToggle, 'function');
  assert.throws(() => tree.DashboardPrimitive({ kind: 'disclosure', title: 'Markdown dashboard', className: 'p-3' }), /consumer visual overrides/);
  assert.throws(() => tree.DashboardPrimitive({ kind: 'heading', children: 'Title', style: { padding: 12 } }), /consumer visual overrides/);
  assert.throws(() => tree.DashboardPrimitive({ kind: 'disclosure' }), /requires a title/);
});

test('native adapter moves host nodes and appends literal text', () => {
  const document = { createElement(tag) { return { tag, attrs:{}, children:[],
    setAttribute(name,value){ this.attrs[name]=value; }, append(value){this.children.push(value);} }; } };
  const { DashboardCanvasLayout, DashboardPrimitive } = createNativeDashboard(document);
  const heading = DashboardPrimitive({kind:'heading',level:1,children:'<literal>'});
  const shell = DashboardCanvasLayout({title:heading});
  assert.equal(shell.attrs.class, 'agentic-dashboard-layout agentic-base-dashboard-layout');
  assert.equal(shell.children[0].children[0].children[0], heading);
  assert.deepEqual(heading.children,['<literal>']);
  const disclosure = DashboardPrimitive({kind:'disclosure', title:'Markdown dashboard', ariaLabel:'Create Markdown dashboard', children:'form'});
  assert.equal(disclosure.attrs.class, 'agentic-panel-surface agentic-panel-disclosure');
  assert.equal(disclosure.attrs['data-selection-target'], 'markdown-dashboard');
  assert.equal(disclosure.attrs.open, undefined);
  assert.equal(disclosure.children[0].attrs.class, 'agentic-panel-header');
  assert.equal(disclosure.children[1].attrs.class, 'agentic-panel-body');
  assert.equal(disclosure.children[1].children[0], 'form');
});

test('range widget preserves intervals, handles a flat series and navigates the source index', async () => {
  const { createDashboardRange } = await import('../site/dashboard-range.mjs');
  const el = () => ({ children: [], dataset: {}, attrs: {}, append(...nodes) { this.children.push(...nodes); },
    setAttribute(key, value) { this.attrs[key] = value; }, focus() { this.focused = true; } });
  const document = { createElement: el, createElementNS: el };
  const first = { label: 'First', open: 5, high: 5, low: 5, close: 5 };
  const second = { label: 'Next', open: 5, high: 8, low: 3, close: 7 };
  let selected;
  const draw = points => createDashboardRange(document, { label: 'Observed range', points, onSelect: value => { selected = value; } });
  assert.throws(() => draw([]), RangeError);
  assert.throws(() => draw([{ ...first, low: 6 }]), RangeError);
  assert.throws(() => draw([{ ...first, open: NaN }]), RangeError);
  const flatLine = draw([first]).children[1].children[0].children[0].children[0].children[0];
  assert.equal(flatLine.attrs.y1, '50');
  const buttons = draw([first, second]).children[1].children[0].children;
  assert.deepEqual(buttons.map(button => button.tabIndex), [-1, 0]);
  buttons[1].onkeydown({ key: 'Home', preventDefault() {} });
  assert.equal(selected, first);
  assert.deepEqual(buttons.map(button => button.attrs['aria-pressed']), ['true', 'false']);
  assert.equal(buttons[0].focused, true);
  buttons[1].onclick();
  assert.equal(selected, second);
});

test('dev serves the published dashboard and browser entry points', {timeout: 10000}, async t => {
  const {spawn} = await import('node:child_process');
  const {once} = await import('node:events');
  const {createInterface} = await import('node:readline');
  const {readFile} = await import('node:fs/promises');
  const child = spawn(process.execPath, ['scripts/dev.mjs', '--port', '0'], {stdio: ['ignore', 'pipe', 'inherit']});
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  });
  const [line] = await once(createInterface({input: child.stdout}), 'line');
  const url = line.match(/http:\/\/127\.0\.0\.1:\d+\//)[0];
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  for (const binding of Object.values(pkg.exports)) {
    const target = typeof binding === 'string' ? binding : binding.import ?? binding.default;
    if (!target?.startsWith('./site/') || !/\.(m?js|css|json)$/.test(target)) continue;
    const response = await fetch(url + target.slice(7));
    assert.equal(response.status, 200, target);
    assert.equal(await response.text(), await readFile(target, 'utf8'), target);
    if (target.endsWith('.mjs')) assert.match(response.headers.get('content-type'), /javascript/);
  }
  assert.equal((await fetch(url + 'package.json')).status, 404);
});

test('evidence primitives label their data and keep missing values unknown', () => {
  const primitive = props => tree.DashboardPrimitive(props);
  const metric = primitive({ kind: 'metric', title: 'Errors', value: 0, unit: 'count' });
  assert.equal(metric.props['data-unknown'], undefined);
  assert.equal(metric.children[1].children[0], 0);
  assert.equal(metric.children[1].children[1].children[0], 'count');
  for (const value of [null, undefined, NaN]) {
    const unknown = primitive({ kind: 'metric', title: 'Errors', value, unit: 'count' });
    assert.equal(unknown.props['data-unknown'], 'true');
    assert.deepEqual(unknown.children[1].children, ['Unknown']);
  }
  const figure = { kind: 'figure', title: 'Latency', axes: { x: 'Time', y: 'Latency (ms)' }, source: 'Probe · 1 h', children: 'chart' };
  assert.deepEqual(primitive(figure).children.map(node => node.props['data-dashboard-part']), ['title', 'axes', 'body', 'source']);
  assert.equal(primitive({ ...figure, children: null }), null);
  assert.throws(() => primitive({ ...figure, axes: { x: 'Time' } }), /axis labels/);
  assert.throws(() => primitive({ ...figure, source: '' }), /requires a source/);
  const table = { kind: 'table', title: 'Runs', headers: ['Run', 'Time (s)'], rows: [['a', null]], source: 'Log' };
  const grid = primitive(table).children[1].children[0].children[0];
  assert.equal(grid.props['data-agentic-table-fit'], 'container');
  assert.equal(grid.children[1].children[0].children[1].children[0], 'Unknown');
  assert.equal(primitive({ ...table, rows: [] }), null);
  assert.throws(() => primitive({ ...table, rows: [['a']] }), /match the headers/);
  assert.equal(primitive({ kind: 'note', children: 'Check this', accent: 'warning' }).props.role, 'note');
  assert.equal(primitive({ kind: 'note', children: [] }), null);
  assert.throws(() => primitive({ kind: 'note', children: 'x', accent: 'teal' }), /Unknown dashboard accent/);
  assert.throws(() => primitive({ kind: 'metric', title: 'x', value: 1, className: 'big' }), /consumer visual overrides/);
});
