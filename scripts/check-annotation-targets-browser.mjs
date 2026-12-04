import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { supportedResponsiveTargets } from 'agentic-design-system/annotation-targets';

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
        <link rel="stylesheet" href="collection-layout.css">
        <div id="table-host" style="--agentic-table-frame-max-block-size: 160px">
          <div class="agentic-table-frame">
            <table data-agentic-table-fit="container" style="border-collapse: separate; border-spacing: 0">
              <thead class="agentic-table-head"><tr><th scope="col" class="agentic-table-column-header">Area</th></tr></thead>
              <tbody>${Array.from({ length: 30 }, (_, index) => `<tr><td style="height: 24px">Area ${index + 1}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`,
    }));
    await table.goto(fixtureUrl);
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
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  await once(server, 'exit').catch(() => {});
}
