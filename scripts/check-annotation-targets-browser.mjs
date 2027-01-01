import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { supportedResponsiveTargets } from 'agentic-design-system/annotation-targets';
import { readdirSync, readFileSync } from 'node:fs';

const tokenFolder = new URL('../site/tokens/', import.meta.url);
const tokenCount = readdirSync(tokenFolder).reduce((total, file) => total + JSON.parse(readFileSync(new URL(file, tokenFolder), 'utf8')).tokens.length, 0);

const server = spawn(process.execPath, ['scripts/dev.mjs', '--port=0'], {
  cwd: process.cwd(), stdio: ['ignore', 'pipe', 'inherit'],
});
let output = '';
const origin = await new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error(`Design System server did not start: ${output}`)), 10_000);
  server.once('error', reject);
  server.stdout.on('data', chunk => {
    output += chunk.toString();
    const match = output.match(/Agentic Design System is live at (http:\/\/127\.0\.0\.1:\d+\/)/u);
    if (match) { clearTimeout(timeout); resolve(match[1]); }
  });
  server.once('exit', code => reject(new Error(`Design System server exited (${code}): ${output}`)));
}).catch(error => { server.kill('SIGTERM'); throw error; });

let browser;
try {
  browser = await chromium.launch({ headless: true });
  assert.deepEqual(Object.keys(supportedResponsiveTargets).sort(), ['iphone-13', 'macbook-pro-16']);
  for (const [device, profile] of Object.entries(supportedResponsiveTargets)) {
    const context = await browser.newContext({ ...profile, serviceWorkers: 'block' });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    // Every part of the page must be nameable: sections, groups, tokens, previews and assets.
    await page.waitForFunction(() => document.querySelector('#assets [data-selection-target="icon.search"]'));
    const spacing = await page.locator('#catalog-navigation').evaluate(nav => {
      const [first, second] = [...nav.children].map(link => link.getBoundingClientRect());
      const horizontal = getComputedStyle(nav).flexDirection === 'row';
      const reference = document.createElement('menu');
      reference.className = 'agentic-menu';
      nav.after(reference);
      const expected = parseFloat(getComputedStyle(reference).gap);
      reference.remove();
      return { expected, actual: horizontal ? second.left - first.right : second.top - first.bottom };
    });
    assert.ok(spacing.expected > 0);
    assert.equal(spacing.actual, spacing.expected, device + ' catalog menu spacing');
    const pageReport = await page.evaluate(async () => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      const { SECTION_ROUTES } = await import('./registry-query.js');
      const { COMPONENT_GROUPS } = await import('./registry-previews.js');
      const failed = [...document.querySelectorAll('[data-preview-error]')].map(node => node.textContent);
      if (failed.length) throw new Error(failed.join('; '));
      const report = assertAnnotationTargets(document, { minTargets: 400, scrollIntoView: true, checkOverlayStylesheet: true });
      const names = new Set(report.targets.map(target => target.name));
      const missing = SECTION_ROUTES.map(route => 'section.' + route.id).filter(name => !names.has(name));
      const previews = report.targets.filter(target => target.name.startsWith('component.')).length;
      const expected = COMPONENT_GROUPS.reduce((total, group) => total + group.components.length, 0);
      const copies = report.targets.filter(target => target.name.startsWith('token.')).length;
      scrollTo(0, 0);
      return { count: report.targetCount, missing, previews, expected, copies };
    });
    assert.deepEqual(pageReport.missing, [], device + ' sections without an annotation target');
    assert.equal(pageReport.previews, pageReport.expected, device + ' component annotation targets');
    assert.equal(pageReport.copies, tokenCount, device + ' token annotation targets');
    process.stdout.write(`${device} whole-page annotation targets passed: ${pageReport.count}\n`);
    const name = 'Usage notes: agentic-panel-background';
    const notes = page.getByRole('button', { name, exact: true });
    const noteDialog = page.getByRole('dialog', { name, exact: true });
    if (profile.hasTouch) await notes.tap();
    else await notes.click();
    await noteDialog.waitFor({ state: 'visible', timeout: 3000 });
    assert.match(await noteDialog.innerText(), /panels, cards, toolbars and dialogs[\s\S]*kg-panel-bg/);
    assert.equal(await notes.locator('.agentic-usage-notes-icon').evaluate(icon => icon.getBoundingClientRect().width), 16);
    assert.equal(await noteDialog.locator('header .agentic-usage-notes-icon').count(), 1);
    assert.equal(await noteDialog.locator('code').innerText(), 'kg-panel-bg');
    assert.equal(await noteDialog.evaluate(node => node.offsetWidth), 320);
    assert.equal(await noteDialog.locator('p').evaluate(node => getComputedStyle(node).fontSize), '13px');
    assert.ok(await noteDialog.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
    }), device + ' notes clipped');
    await page.keyboard.press('Escape');
    assert.equal(await noteDialog.count(), 0);
    assert.ok(await notes.evaluate(node => node === document.activeElement));
    await notes.press('Enter');
    await noteDialog.getByRole('button', { name: 'Close' }).click();
    assert.equal(await notes.getAttribute('aria-expanded'), 'false');
    await notes.click();
    await notes.click();
    assert.equal(await noteDialog.count(), 0);
    // An annotation tool can reach every part of an open note, and using the tool never closes it.
    const component = page.getByRole('button', { name: 'Usage notes: Usage notes', exact: true });
    const componentDialog = page.getByRole('dialog', { name: 'Usage notes: Usage notes', exact: true });
    await component.click();
    assert.match(await componentDialog.innerText(), /You provide:[\s\S]*Do:[\s\S]*Avoid:[\s\S]*react\/usage-notes[\s\S]*Prop\s+Type\s+Notes/u);
    await page.evaluate(async () => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      assertAnnotationTargets(document.querySelector('.agentic-usage-notes'), { requiredTargets: ['usage-notes.usage-notes'] });
    });
    const notePoint = await componentDialog.locator('li').first().evaluate(node => {
      const box = node.getBoundingClientRect();
      return { x: box.left + 20, y: box.top + 8 };
    });
    const overlay = await page.evaluate(({ x, y }) => {
      const tool = document.createElement('div');
      tool.id = 'annotation-tool';
      tool.style.cssText = 'position:fixed;inset:0;z-index:2147483647';
      tool.attachShadow({ mode: 'open' });
      document.body.append(tool);
      return { covers: document.elementFromPoint(x, y) === tool, beneath: document.elementsFromPoint(x, y)[1].closest('[data-selection-target]').dataset.selectionTarget };
    }, notePoint);
    assert.deepEqual(overlay, { covers: true, beneath: 'usage-notes.usage-notes' });
    for (const [x, y] of [[notePoint.x, notePoint.y], [2, 2]]) {
      await page.mouse.click(x, y);
      await page.waitForTimeout(50);
      assert.equal(await componentDialog.count(), 1, device + ' annotation closed the note');
    }
    await page.evaluate(() => document.querySelector('#annotation-tool').remove());
    await page.mouse.click(2, 2);
    await componentDialog.waitFor({ state: 'detached', timeout: 3000 });
    // Native consumers can supply text, never executable markup or a second panel.
    const detached = await page.evaluate(async () => {
      const { createUsageNotes } = await import('./usage-notes.js');
      const open = text => {
        const button = createUsageNotes({ name: text, content: [text, { code: '<img>' }] });
        document.body.append(button);
        button.click();
        return button;
      };
      const first = open('First');
      const second = open('Second');
      const panel = document.getElementById(second.getAttribute('aria-controls'));
      const report = {
        open: document.querySelectorAll('.agentic-usage-notes').length,
        previous: first.getAttribute('aria-expanded'),
        text: panel.querySelector('code').textContent,
        images: panel.querySelectorAll('img').length,
      };
      first.remove();
      second.remove();
      await new Promise(resolve => requestAnimationFrame(resolve));
      return { ...report, detached: !panel.isConnected };
    });
    assert.deepEqual(detached, { open: 1, previous: 'false', text: '<img>', images: 0, detached: true });
    const trigger = page.locator('[data-selection-target="floating-panel-preview-trigger"]');
    await trigger.waitFor({ state: 'visible' });
    await page.locator('#dashboard-primitives').waitFor({ state: 'visible' });
    const disclosureHits = await page.evaluate(() => {
      const details = document.querySelector('#dashboard-primitives');
      details.open = true;
      details.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const nameAt = element => {
        const bounds = element.getBoundingClientRect();
        const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
        return hit?.closest('[data-selection-target]')?.getAttribute('data-selection-target') ?? '';
      };
      return {
        summary: nameAt(details.querySelector('summary')),
        body: nameAt(details.querySelector('.agentic-panel-body')),
      };
    });
    assert.equal(disclosureHits.summary, 'dashboard-primitives', device + ' disclosure summary hit');
    assert.equal(disclosureHits.body, 'dashboard-primitives', device + ' disclosure body hit');
    await page.evaluate(async () => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      assertAnnotationTargets(document.querySelector('[data-selection-target="floating-panel-preview-trigger"]'), {
        requiredTargets: ['floating-panel-preview-trigger'], checkOverlayStylesheet: true,
      });
    });
    const triggerBox = await trigger.boundingBox();
    if (profile.hasTouch) {
      assert.ok(triggerBox.width >= 44 && triggerBox.height >= 44, device + ' toolbar touch target');
      await trigger.tap();
    } else {
      await trigger.click();
    }
    const dialog = page.locator('[data-selection-target="floating-panel-preview-dialog"]');
    await dialog.waitFor({ state: 'visible' });
    const report = await page.evaluate(async () => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      return assertAnnotationTargets(document.querySelector('[data-selection-target="floating-panel-preview-dialog"]'), {
        requiredTargets: ['floating-panel-preview-dialog'], checkOverlayStylesheet: true,
      });
    });
    assert.equal(report.targets[0].name, 'floating-panel-preview-dialog');
    const bounds = await dialog.boundingBox();
    assert.ok(bounds.width > 0 && bounds.height > 0 && bounds.x >= -1 && bounds.y >= -1 &&
      bounds.x + bounds.width <= profile.viewport.width + 1 && bounds.y + bounds.height <= profile.viewport.height + 1,
      device + ' FloatingPanel outside browser viewport ' + JSON.stringify(bounds));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, device + ' horizontal overflow');
    assert.deepEqual(pageErrors, []);
    const svgPage = await context.newPage();
    await svgPage.goto(origin, { waitUntil: 'domcontentloaded' });
    await svgPage.evaluate(() => {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', '60');
      svg.setAttribute('height', '60');
      svg.style.cssText = 'position:fixed;top:0;left:0;z-index:99999;background:white';
      const marker = document.createElementNS(ns, 'g');
      marker.setAttribute('role', 'button');
      marker.setAttribute('tabindex', '0');
      marker.setAttribute('aria-label', 'Map marker');
      marker.setAttribute('data-selection-target', 'fixture.map-marker');
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('width', '44');
      rect.setAttribute('height', '44');
      rect.setAttribute('fill', 'transparent');
      marker.append(rect);
      svg.append(marker);
      document.body.append(svg);
      const activate = () => { marker.dataset.activations = String(Number(marker.dataset.activations ?? 0) + 1); };
      marker.addEventListener('click', activate);
      marker.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
      });
    });
    const marker = svgPage.locator('[data-selection-target="fixture.map-marker"]');
    const svgAudit = await marker.evaluate(async element => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      return assertAnnotationTargets(element, { requiredTargets: ['fixture.map-marker'] });
    });
    assert.equal(svgAudit.targets[0].ok, true);
    if (profile.hasTouch) await marker.tap();
    else await marker.click();
    await marker.press('Enter');
    assert.equal(await marker.getAttribute('data-activations'), '2');
    await svgPage.close();
    await assert.rejects(page.evaluate(async () => {
      const { assertAnnotationTargets } = await import('./annotation-targets.js');
      return assertAnnotationTargets({ requiredTargets: ['missing-product-surface'] });
    }), /required-target-missing/u);
    const blocked = await context.newPage();
    await blocked.setContent(`<meta http-equiv="Content-Security-Policy" content="style-src 'none'">
      <button data-selection-target="fixture">Fixture</button>`);
    const { assertAnnotationTargets } = await import('agentic-design-system/annotation-targets');
    await assert.rejects(blocked.evaluate(assertAnnotationTargets, {
      requiredTargets: ['fixture'], checkOverlayStylesheet: true,
    }), /overlay-stylesheet-blocked/u);
    process.stdout.write(`${device} rendered annotation targets passed: ${report.targetCount}\n`);
    const table = await context.newPage();
    const fixtureUrl = new URL('sticky-table-fixture', origin).href;
    await table.route(fixtureUrl, route => route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="stylesheet" href="vendor/shared-ui-profile.css">
        <link rel="stylesheet" href="collection-layout.css">
        <link rel="stylesheet" href="panel-section.css">
        <link rel="stylesheet" href="skills-commands.css">
        <link rel="stylesheet" href="hover.css">
        <style>body { --agentic-theme-panel-bg: rgb(255 255 255 / 90%); --kg-text-secondary: rgb(45 67 89); }</style>
        <div id="table-host" style="--agentic-table-frame-max-block-size: 160px">
          <div class="agentic-table-frame">
            <table data-agentic-table-fit="container" style="border-collapse: separate; border-spacing: 0">
              <thead class="agentic-table-head"><tr><th scope="col" class="agentic-table-column-header">Area</th></tr></thead>
              <tbody>${Array.from({ length: 30 }, (_, index) => `<tr><td style="height: 24px">Area ${index + 1}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
        <article class="agentic-collection-scrollport" style="inline-size: min(100%, 320px); --agentic-table-frame-max-block-size: 210px">
          <header class="agentic-sticky-header agentic-collection-toolbar-header">
            <section class="agentic-table-toolbar" role="toolbar"><button class="agentic-toolbar-item">Actions</button></section>
          </header>
          <section data-agentic-collection-content>
            <div class="agentic-table-frame">
              <table style="inline-size: 1450px; table-layout: fixed; border-collapse: separate; border-spacing: 0">
                <thead class="agentic-table-head"><tr><th scope="col" class="agentic-table-column-header" data-agentic-table-frozen="start">Name</th><th scope="col" class="agentic-table-column-header">Value</th></tr></thead>
                <tbody>${Array.from({ length: 30 }, (_, index) => `<tr><th scope="row" data-agentic-table-frozen="start" style="height: 24px">Row ${index + 1}</th><td>Value</td></tr>`).join('')}</tbody>
              </table>
            </div>
          </section>
        </article>
        <section class="agentic-panel-tab-layout" style="block-size: 168px">
          <header class="agentic-panel-tab-header"><h2 class="agentic-panel-section-title">Details</h2><div class="agentic-panel-section-actions"><button class="agentic-toolbar-item agentic-panel-expand-collapse-all" data-icon-only data-collapsed="false" aria-label="Collapse All"><span class="agentic-disclosure-control" data-direction="down" data-expanded="true"><svg class="agentic-icon agentic-disclosure-chevron"></svg></span></button></div></header>
          <nav class="agentic-panel-tab-toolbar"><button class="agentic-toolbar-item">Panel action</button></nav>
          <div class="agentic-panel-tab-body">
            <section class="agentic-panel-section" data-agentic-flush-top="false">
              <header class="agentic-panel-section-header" data-agentic-sticky="true">
                <h3 class="agentic-panel-section-title"><button class="agentic-panel-section-toggle"><span>Actions</span><span class="agentic-disclosure-control" data-direction="down" data-expanded="false"><svg class="agentic-icon agentic-disclosure-chevron"></svg></span></button></h3>
              </header>
              <section class="agentic-panel-section-body" style="block-size: 220px"><p class="agentic-panel-section-description" style="--agentic-base-muted:#6b7280;--agentic-base-text-secondary:#9ca3af">Actions available in this view</p><label class="agentic-panel-section-content">Field <input></label><dl class="agentic-ktv-row"><dt>Key</dt><dd>Value</dd></dl></section>
            </section>
          </div>
        </section>
        <section class="agentic-skills-catalog" style="block-size: 168px">
          <header class="agentic-skills-header"><h2>Catalog</h2></header>
          <div class="agentic-skills-body">
            <details class="agentic-panel-section" data-agentic-section open>
              <summary class="agentic-panel-section-header" data-agentic-sticky="true">Reference</summary>
              <section class="agentic-panel-section-body" style="block-size: 220px">Reference notes</section>
            </details>
          </div>
        </section>`,
    }));
    await table.goto(fixtureUrl);
    const tabHeaderAlignment = await table.evaluate(() => {
      const panel = document.querySelector('.agentic-panel-tab-layout');
      return ['ltr', 'rtl'].map(direction => {
        panel.dir = direction;
        const title = panel.querySelector('.agentic-panel-tab-header h2');
        const action = panel.querySelector('.agentic-panel-tab-header button');
        const section = panel.querySelector('.agentic-panel-section-toggle');
        const edge = node => { const range = document.createRange(); range.selectNodeContents(node); const r = range.getBoundingClientRect(); return direction === 'ltr' ? r.left : r.right; };
        const iconEdge = node => { const r = node.querySelector('svg').getBoundingClientRect(); return direction === 'ltr' ? r.right : r.left; };
        const a = action.getBoundingClientRect(), t = title.getBoundingClientRect();
        const header = panel.querySelector('.agentic-panel-tab-header').getBoundingClientRect();
        const sectionHeader = panel.querySelector('.agentic-panel-section-header').getBoundingClientRect();
        const toolbar = panel.querySelector('.agentic-panel-tab-toolbar').getBoundingClientRect();
        const tool = panel.querySelector('.agentic-panel-tab-toolbar button').getBoundingClientRect();
        const typography = node => {
          const {fontFamily, fontSize, fontWeight, lineHeight, color} = getComputedStyle(node);
          return [fontFamily, fontSize, fontWeight, lineHeight, color];
        };
        const disclosure = node => {
          const target = node.querySelector('.agentic-disclosure-control');
          const {width, height} = target.getBoundingClientRect();
          return [width, height, getComputedStyle(target.querySelector('svg')).color];
        };
        return { tab: [typography(title), disclosure(action), header.height],
          section: [typography(section), disclosure(section), sectionHeader.height],
          direction, title: edge(title) - edge(section.firstElementChild), icon: iconEdge(action) - iconEdge(section), row: a.top + a.height / 2 - t.top - t.height / 2,
          dividerStart: header.left - sectionHeader.left, dividerEnd: header.right - sectionHeader.right,
          toolbarHeight: toolbar.height - header.height, toolbarStart: direction === 'ltr' ? tool.left - sectionHeader.left : tool.right - sectionHeader.right,
          buttonFits: tool.top >= toolbar.top && tool.bottom <= toolbar.bottom };
      });
    });
    for (const {direction, tab, section} of tabHeaderAlignment) {
      assert.deepEqual(section, tab, device + ' ' + direction + ' disclosure style and row height');
    }
    assert.ok(tabHeaderAlignment.every(({title, icon, row, dividerStart, dividerEnd, toolbarHeight, toolbarStart, buttonFits}) => Math.abs(title) <= 1 && Math.abs(icon) <= 1 && Math.abs(row) <= 1 && Math.abs(dividerStart) <= 1 && Math.abs(dividerEnd) <= 1 && Math.abs(toolbarHeight) <= 1 && Math.abs(toolbarStart) <= 1 && buttonFits), JSON.stringify(tabHeaderAlignment));
    const crowdedHeader = await table.evaluate(() => {
      const header = document.querySelector('.agentic-panel-tab-header');
      const actions = header.querySelector('.agentic-panel-section-actions');
      header.style.inlineSize = '240px';
      const expected = header.getBoundingClientRect().height;
      const added = Array.from({ length: 12 }, () => { const button = document.createElement('button'); button.className = 'agentic-toolbar-item'; button.textContent = 'Action'; actions.append(button); return button; });
      const row = header.getBoundingClientRect(), title = header.querySelector('h2').getBoundingClientRect();
      const result = { height: row.height, expected, titleWidth: title.width, scrollable: actions.scrollWidth > actions.clientWidth };
      added.forEach(button => button.remove()); header.style.removeProperty('inline-size');
      return result;
    });
    assert.ok(Math.abs(crowdedHeader.height - crowdedHeader.expected) <= 1 && crowdedHeader.titleWidth > 40 && crowdedHeader.scrollable, JSON.stringify(crowdedHeader));
    // The Expand All label must never hide the disclosure control of the section below it.
    const headerLabels = await table.evaluate(async () => {
      const { installHoverLabels } = await import('./hover.js');
      const release = installHoverLabels(document);
      const panel = document.querySelector('.agentic-panel-tab-layout');
      const header = panel.querySelector('.agentic-panel-tab-header');
      const actions = header.querySelector('.agentic-panel-section-actions');
      const button = actions.querySelector('button');
      const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const measure = target => {
        target.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        const label = document.querySelector('[data-agentic-hover-root]').getBoundingClientRect();
        const row = header.getBoundingClientRect();
        const result = { row: label.top >= row.top && label.bottom <= row.bottom,
          action: [...actions.children].some(node => overlaps(label, node.getBoundingClientRect())),
          disclosure: overlaps(label, panel.querySelector('.agentic-panel-section-toggle .agentic-disclosure-control').getBoundingClientRect()) };
        target.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
        return result;
      };
      const toolbar = panel.querySelector('.agentic-panel-tab-toolbar');
      toolbar.hidden = true; button.title = 'Expand All';
      const single = ['ltr', 'rtl'].map(direction => { panel.dir = direction; return measure(button); });
      const second = button.cloneNode(true); second.title = 'Second action'; actions.append(second);
      const sibling = measure(second);
      second.remove(); toolbar.hidden = false; button.removeAttribute('title'); panel.removeAttribute('dir'); release();
      return { single, sibling, left: document.querySelectorAll('[data-agentic-hover-root]').length };
    });
    const clearLabel = { row: true, action: false, disclosure: false };
    assert.deepEqual(headerLabels, { single: [clearLabel, clearLabel], sibling: clearLabel, left: 0 }, device + ' header action label');
    const nativeDisclosure = await table.evaluate(async () => {
      const { mountSkillsCommandsHeader } = await import('./skills-commands.js');
      const host = document.createElement('div'); document.body.append(host);
      let clicks = 0;
      const header = mountSkillsCommandsHeader(host, () => {});
      header.setDisclosure(true, false, () => clicks++);
      const button = host.querySelector('.agentic-panel-expand-collapse-all');
      const title = host.querySelector('.agentic-skills-header h2');
      const reference = document.querySelector('.agentic-panel-tab-header h2');
      const referencePanel = reference.closest('.agentic-panel-tab-layout');
      const previousDirection = referencePanel.dir; referencePanel.dir = 'ltr';
      const textEdge = node => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect().left; };
      const titleRect = title.getBoundingClientRect(), buttonRect = button.getBoundingClientRect();
      const alignment = { inset: (textEdge(title) - host.getBoundingClientRect().left) - (textEdge(reference) - referencePanel.getBoundingClientRect().left),
        row: titleRect.top + titleRect.height / 2 - buttonRect.top - buttonRect.height / 2 };
      referencePanel.dir = previousDirection;
      const collapse = { label: button.getAttribute('aria-label'), transform: getComputedStyle(button.querySelector('svg')).transform,
        text: button.textContent.trim(), paths: button.querySelectorAll('svg path').length, iconOnly: button.hasAttribute('data-icon-only') };
      button.click(); header.setDisclosure(true, true, () => clicks++);
      const expand = { label: button.getAttribute('aria-label'), transform: getComputedStyle(button.querySelector('svg')).transform };
      header.destroy(); host.remove();
      return { collapse, expand, clicks, alignment };
    });
    assert.equal(nativeDisclosure.collapse.label, 'Collapse All');
    assert.equal(nativeDisclosure.expand.label, 'Expand All');
    assert.equal(nativeDisclosure.collapse.text, '');
    assert.equal(nativeDisclosure.collapse.paths, 2);
    assert.equal(nativeDisclosure.collapse.iconOnly, true);
    assert.notEqual(nativeDisclosure.collapse.transform, nativeDisclosure.expand.transform);
    assert.equal(nativeDisclosure.clicks, 1);
    assert.ok(Math.abs(nativeDisclosure.alignment.inset) <= 1 && Math.abs(nativeDisclosure.alignment.row) <= 1, JSON.stringify(nativeDisclosure.alignment));
    const scrollSamples = await table.evaluate(async () => {
      const frame = document.querySelector('.agentic-table-frame');
      const header = frame.querySelector('thead');
      const samples = [];
      for (const offset of [0, 48, 240, 75, 0]) {
        frame.scrollTop = offset;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        samples.push({
          offset: frame.scrollTop,
          gap: header.getBoundingClientRect().top - frame.getBoundingClientRect().top,
          inset: getComputedStyle(header).insetBlockStart,
        });
      }
      return samples;
    });
    assert.deepEqual(scrollSamples.map(sample => sample.offset), [0, 48, 240, 75, 0]);
    assert.ok(scrollSamples.every(sample => sample.inset === '0px'), device + ' header inset must be flush');
    assert.ok(scrollSamples.every(sample => Math.abs(sample.gap) <= 1), device + ' header moved ' + JSON.stringify(scrollSamples));
    process.stdout.write(`${device} table header stayed flush on scroll down and up\n`);
    const nativeSamples = await table.evaluate(async () => {
      const port = document.querySelector('.agentic-collection-scrollport');
      const toolbar = port.querySelector('header');
      const grid = port.querySelector('table');
      const { createStickyTableHeader } = await import('./collection-layout.js');
      const positioner = createStickyTableHeader(grid, [grid.parentElement, port]);
      const samples = [];
      for (const top of [45, 110, port.scrollHeight, 64, 0]) {
        port.scrollTop = top;
        port.scrollLeft = 90;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        positioner.update();
        const bar = toolbar.getBoundingClientRect();
        const head = grid.tHead.getBoundingClientRect();
        samples.push({
          x: port.scrollLeft, y: port.scrollTop, gap: head.top - bar.bottom,
          toolbarX: bar.left - port.getBoundingClientRect().left,
          frozenX: grid.tHead.rows[0].cells[0].getBoundingClientRect().left - port.getBoundingClientRect().left,
          frozenAlignment: grid.tHead.rows[0].cells[0].getBoundingClientRect().left - grid.tBodies[0].rows[0].cells[0].getBoundingClientRect().left,
          alignment: grid.tHead.rows[0].cells[1].getBoundingClientRect().left - grid.tBodies[0].rows[0].cells[1].getBoundingClientRect().left,
          transformed: Boolean(grid.tHead.style.transform),
        });
      }
      const end = port.scrollHeight - port.clientHeight;
      const pinnedTop = toolbar.getBoundingClientRect().top;
      const tail = document.createElement('div');
      tail.style.blockSize = '100vh';
      document.body.append(tail);
      window.scrollBy(0, 120);
      await new Promise(resolve => requestAnimationFrame(resolve));
      const outerMovement = pinnedTop - toolbar.getBoundingClientRect().top;
      window.scrollTo(0, 0);
      tail.remove();
      return { samples, end, outerMovement };
    });
    assert.deepEqual(nativeSamples.samples.map(sample => sample.y), [45, 110, nativeSamples.end, 64, 0]);
    assert.ok(nativeSamples.samples.every(sample => sample.x === 90 && Math.abs(sample.gap) <= 1
      && Math.abs(sample.toolbarX) <= 1 && Math.abs(sample.alignment) <= 1
      && Math.abs(sample.frozenX) <= 1 && Math.abs(sample.frozenAlignment) <= 1 && !sample.transformed), JSON.stringify(nativeSamples));
    assert.ok(nativeSamples.outerMovement > 0, device + ' stacked rows must leave with the collection');
    const panes = await table.evaluate(async () => {
      const { createColumnResizeHandle, createFrozenPanes } = await import('./collection-layout.js');
      const results = {};
      for (const direction of ['ltr', 'rtl']) {
        const frame = document.createElement('div'); frame.className = 'agentic-table-frame'; frame.dir = direction;
        frame.style.cssText = 'inline-size: 320px; block-size: 240px';
        const cells = (tag, row) => Array.from({ length: 9 }, (_, column) => `<${column ? tag : 'th'}${column ? '' : ' data-agentic-table-frozen="start"'} style="min-inline-size:60px;block-size:24px;padding:0">${row}.${column}</${column ? tag : 'th'}>`).join('');
        frame.innerHTML = `<table data-agentic-table-fit><thead class="agentic-table-head"><tr>${cells('th', 'h')}</tr></thead><tbody>${Array.from({ length: 30 }, (_, row) => `<tr>${cells('td', row)}</tr>`).join('')}</tbody></table>`;
        document.body.append(frame);
        const grid = frame.firstElementChild, control = createFrozenPanes(grid);
        const picked = grid.tBodies[0].rows[1].cells[1];
        picked.className = 'agentic-grid-cell'; picked.tabIndex = 0; picked.setAttribute('role', 'gridcell'); picked.setAttribute('aria-selected', 'true');
        const marks = () => [...grid.querySelectorAll('th, td')].map(cell => [cell.dataset.agenticTableFrozen, cell.style.getPropertyValue('--agentic-table-frozen-inline'), cell.style.getPropertyValue('--agentic-table-frozen-block')].join());
        const before = marks().join('|');
        const place = cell => { const port = frame.getBoundingClientRect(), box = cell.getBoundingClientRect(); return [Math.round(direction === 'rtl' ? port.right - box.right : box.left - port.left), Math.round(box.top - port.top)]; };
        const probe = () => [grid.tHead.rows[0].cells[1], grid.tBodies[0].rows[0].cells[0], grid.tBodies[0].rows[1].cells[1], grid.tBodies[0].rows[1].cells[3], grid.tBodies[0].rows[5].cells[1]].map(place);
        const pinned = control.update({ rows: 2, columns: 1 }), still = probe();
        frame.scrollTop = 200; frame.scrollLeft = direction === 'rtl' ? -150 : 150; const moved = probe();
        const target = grid.tBodies[0].rows[3].cells[2]; target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const reach = place(target), edges = [place(grid.tBodies[0].rows[0].cells[1])[0] + 60, place(grid.tBodies[0].rows[1].cells[0])[1] + grid.tBodies[0].rows[1].offsetHeight];
        const crowded = control.update({ rows: 2, columns: 6 });
        control.update(); control.destroy(); const restored = marks().join('|') === before && !frame.style.scrollPadding;
        const seen = [], head = grid.tHead.rows[0].cells[2];
        const handle = createColumnResizeHandle(document, { label: 'Resize column', width: 100, min: 60, max: 130, onPreview: width => seen.push(['preview', width]), onCommit: width => seen.push(['commit', width]) });
        head.append(handle.element); handle.element.focus();
        handle.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        handle.element.setPointerCapture = () => {};
        const pointer = (type, clientX) => handle.element.dispatchEvent(new PointerEvent(type, { clientX, button: 0, bubbles: true }));
        pointer('pointerdown', 100); pointer('pointermove', 90); pointer('pointerup', 90); pointer('pointerdown', 100); pointer('pointermove', 400); pointer('pointercancel', 400);
        results[direction] = { pinned, still, moved, reach, edges, crowded, restored, seen, now: handle.element.getAttribute('aria-valuenow') };
        handle.destroy(); frame.remove();
      }
      return results;
    });
    for (const [direction, { pinned, still, moved, reach, edges, crowded, restored, seen, now }] of Object.entries(panes)) {
      const label = `${device} ${direction} frozen panes ${JSON.stringify({ still, moved, reach, edges })}`, sign = direction === 'rtl' ? -1 : 1;
      assert.deepEqual(pinned, { rows: 2, columns: 1 }, label);
      assert.equal(still[1][0], 0, label); assert.equal(still[2][0], still[0][0], label);
      assert.deepEqual([moved[0], moved[1], moved[2]], [still[0], still[1], still[2]], label);
      assert.equal(moved[3][1], still[3][1], label); assert.notEqual(moved[3][0], still[3][0], label);
      assert.equal(moved[4][0], still[4][0], label); assert.notEqual(moved[4][1], still[4][1], label);
      assert.ok(reach[0] >= edges[0] - 1 && reach[1] >= edges[1] - 1, `${label} covers a revealed cell`);
      assert.deepEqual(crowded, { rows: 2, columns: 0 }, `${label} must release columns that fill the frame`);
      assert.ok(restored, `${label} must restore the table`);
      const step = 100 + 16 * sign, drag = step - 10 * sign, limit = sign > 0 ? 130 : 60;
      assert.deepEqual(seen, [['commit', step], ['preview', drag], ['commit', drag], ['preview', limit], ['preview', drag]]);
      assert.equal(now, String(drag));
    }
    process.stdout.write(`${device} frozen panes and column edges follow both text directions\n`);
    const embeddedSamples = await table.evaluate(async () => {
      const { bindStickyCollectionToolbar, createStickyTableHeader } = await import('./collection-layout.js');
      const collection = document.querySelector('.agentic-collection-scrollport').cloneNode(true);
      collection.className = '';
      collection.style.cssText = 'overflow: clip; inline-size: min(100%, 320px); border: var(--agentic-panel-border)';
      const toolbar = collection.querySelector('header');
      toolbar.classList.remove('agentic-collection-toolbar-header');
      toolbar.dataset.agenticCollectionToolbar = toolbar.dataset.agenticSticky = 'true';
      const grid = collection.querySelector('table');
      const frame = grid.parentElement;
      const viewer = document.createElement('div');
      viewer.style.cssText = 'block-size: 210px; overflow: auto';
      const tail = document.createElement('div');
      tail.style.blockSize = '210px';
      viewer.append(collection, tail);
      document.body.append(viewer);
      const unbind = bindStickyCollectionToolbar(toolbar);
      const positioner = createStickyTableHeader(grid, [frame, viewer]);
      positioner.update();
      const animation = grid.tHead.getAnimations()[0];
      const samples = [];
      const pinnedPositions = [];
      const borderWidths = [getComputedStyle(toolbar, '::before').borderBlockStartWidth];
      for (const offset of [45, 168, 252, 72, 0]) {
        const gap = new Promise(resolve => viewer.addEventListener('scroll', () => {
          resolve(grid.tHead.getBoundingClientRect().top - toolbar.getBoundingClientRect().bottom);
        }, { once: true }));
        viewer.scrollTop = offset;
        samples.push(await gap);
        const topEdge = getComputedStyle(toolbar, '::before');
        borderWidths.push(topEdge.pointerEvents === 'none' ? topEdge.borderBlockStartWidth : '0px');
        if (offset > 0) {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          pinnedPositions.push(toolbar.getBoundingClientRect().top - viewer.getBoundingClientRect().top);
        }
      }
      const linked = animation?.timeline === toolbar.getAnimations()[0]?.timeline
        && animation?.timeline?.source === viewer && animation === grid.tHead.getAnimations()[0];
      const frameBorder = getComputedStyle(collection).borderBlockStartWidth;
      const topBorder = borderWidths[0] === '0px' && borderWidths.at(-1) === '0px'
        && borderWidths.slice(1, -1).every(width => width === frameBorder);
      frame.scrollLeft = 90;
      viewer.scrollTop = grid.offsetHeight - grid.tHead.offsetHeight + 10;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const released = grid.getBoundingClientRect().bottom - grid.tHead.getBoundingClientRect().bottom;
      const alignment = grid.tHead.rows[0].cells[1].getBoundingClientRect().left
        - grid.tBodies[0].rows[0].cells[1].getBoundingClientRect().left;
      positioner.reset();
      viewer.scrollTop = 100;
      await new Promise(resolve => viewer.addEventListener('scroll', resolve, { once: true }));
      const reset = grid.tHead.getAnimations().length === 0 && toolbar.getAnimations().length === 0
        && grid.tHead.style.transform === '' && getComputedStyle(toolbar).position === 'sticky';
      unbind();
      toolbar.remove();
      viewer.scrollTop = 0;
      const standalone = createStickyTableHeader(grid, [frame, viewer]);
      standalone.update();
      viewer.scrollTop = 110;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const standalonePinned = Math.abs(grid.tHead.getBoundingClientRect().top - viewer.getBoundingClientRect().top) <= 1
        && grid.tHead.getAnimations()[0]?.timeline.source === viewer;
      viewer.scrollTop = grid.offsetHeight - grid.tHead.offsetHeight + 10;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const standaloneReleased = Math.abs(grid.getBoundingClientRect().bottom - grid.tHead.getBoundingClientRect().bottom) <= 1;
      standalone.reset();
      viewer.remove();
      return { samples, pinnedPositions, linked, released, alignment, reset, topBorder, standalonePinned, standaloneReleased };
    });
    assert.ok(embeddedSamples.linked && embeddedSamples.reset && embeddedSamples.topBorder
      && embeddedSamples.standalonePinned && embeddedSamples.standaloneReleased && Math.abs(embeddedSamples.released) <= 1
      && Math.abs(embeddedSamples.alignment) <= 1 && embeddedSamples.samples.every(gap => Math.abs(gap) <= 1)
      && embeddedSamples.pinnedPositions.every(top => Math.abs(top) <= 1),
      device + ' embedded header moved during the scroll event ' + JSON.stringify(embeddedSamples));
    const sectionSamples = await table.evaluate(async () => {
      const samples = [];
      for (const frame of document.querySelectorAll('.agentic-panel-tab-body, .agentic-skills-body')) {
        const header = frame.querySelector('.agentic-panel-section-header');
        for (const offset of [12, 60, 24, 0]) {
          frame.scrollTop = offset;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const bounds = header.getBoundingClientRect();
          const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
          samples.push({ requested: offset, actual: frame.scrollTop, gap: bounds.top - frame.getBoundingClientRect().top,
            color: getComputedStyle(header).backgroundColor, visible: header.contains(hit) });
        }
      }
      return samples;
    });
    const sectionAlignment = await table.evaluate(() => {
      const body = document.querySelector('.agentic-panel-tab-body');
      const heading = body.querySelector('.agentic-panel-section-toggle');
      const description = body.querySelector('.agentic-panel-section-description');
      const content = body.querySelector('.agentic-panel-section-content');
      const key = body.querySelector('.agentic-ktv-row dt');
      return ['ltr', 'rtl'].map(direction => {
        body.dir = direction;
        const edge = node => { const r = document.createRange(); r.selectNodeContents(node); const rect = r.getBoundingClientRect(); return direction === 'ltr' ? rect.left : rect.right; };
        return { direction, description: edge(description) - edge(heading), content: edge(content) - edge(heading), key: edge(key) - edge(heading), color: getComputedStyle(description).color };
      });
    });
    assert.ok(sectionAlignment.every(sample => Math.abs(sample.description) < 1 && Math.abs(sample.content) < 1 && Math.abs(sample.key) < 1 && sample.color === 'rgb(156, 163, 175)'),
      device + ' section content misaligned ' + JSON.stringify(sectionAlignment));
    assert.equal(sectionSamples.length, 8);
    assert.ok(sectionSamples.every(sample => sample.requested === sample.actual && Math.abs(sample.gap) <= 1
      && sample.visible && /^rgb\(/.test(sample.color)), device + ' panel header moved or bled ' + JSON.stringify(sectionSamples));
    process.stdout.write(`${device} panel and native disclosure headers stayed flush and clickable\n`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  await once(server, 'exit').catch(() => {});
}
