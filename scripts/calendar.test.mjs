import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('The ISO date navigator shares the color palette frame in light and dark', async () => {
  const executablePath = process.env.CHROME_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, colorScheme: 'light' });
    const assets = new Set(['/calendar.mjs', '/calendar.css', '/popover-surface.css', '/color.js', '/hover-text.js', '/dropdown-menu.js', '/rich-text.css', '/toolbar-icons.js', '/icons.json', '/vendor/shared-ui-profile.css']);
    await page.route('http://localhost/**', route => {
      const { pathname } = new URL(route.request().url());
      if (!assets.has(pathname)) {
        return route.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><html lang="en">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="color-scheme" content="light dark">
          <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/calendar.css">
          <link rel="stylesheet" href="/rich-text.css">
          <script type="module">
          import {createCalendarNavigator} from '/calendar.mjs';
          import {createColorPalette} from '/color.js';
          const calendar = createCalendarNavigator(document, {
            label: 'Board date', value: '2024-03-01', max: '2024-03-04', optional: true,
            onSelect: day => { document.body.dataset.value = day; },
          });
          const evidence = createCalendarNavigator(document, {
            label: 'Evidence date', value: '', max: '9999-12-31', optional: true, showLabel: false,
            referenceDay: '2024-03-02', referenceLabel: 'Use today',
            onSelect: day => { document.body.dataset.evidence = day; },
          });
          const palette = document.createElement('section');
          palette.className = 'agentic-color-palette';
          palette.setAttribute('aria-label','Reference color palette');
          createColorPalette(palette, {value:'#3b82f6', onValueChange() {}});
          const menu = document.createElement('menu');
          menu.className = 'agentic-menu';
          menu.innerHTML = '<li><button class="agentic-form-control agentic-menu-option agentic-menu-selected">Reference choice</button></li>'
            + '<li><button aria-pressed="true">Autosave</button></li>';
          const currentFile = document.createElement('button');
          currentFile.className = 'agentic-control-edge';
          currentFile.setAttribute('aria-current', 'page');
          currentFile.textContent = 'Current file';
          const formControls = document.createElement('div');
          formControls.className = 'agentic-form-controls';
          formControls.innerHTML = '<input aria-label="Inherited text field"><select aria-label="Inherited select"><option>All</option></select>';
          document.body.append(calendar.element, palette, menu, currentFile, formControls, evidence.element);
          </script>
          <body data-agentic-typography></body>` });
      }
      const types = { mjs: 'text/javascript', js: 'text/javascript', json: 'application/json', css: 'text/css' };
      return readFile(new URL('../site' + pathname, import.meta.url)).then(body =>
        route.fulfill({ contentType: types[pathname.split('.').at(-1)], body }));
    });
    await page.goto('http://localhost/');
    const evidenceTrigger = page.getByRole('button', { name: 'Evidence date, Any date' });
    await evidenceTrigger.click();
    const evidencePicker = page.getByRole('region', { name: 'Evidence date navigator' });
    assert.equal(await evidencePicker.getByRole('textbox').inputValue(), '2024-03');
    assert.equal(await evidencePicker.getByRole('button', { name: 'Next month' }).isEnabled(), true);
    await evidencePicker.getByRole('button', { name: 'Use today' }).click();
    assert.equal(await page.locator('body').getAttribute('data-evidence'), '2024-03-02');
    assert.equal(await evidencePicker.isVisible(), false);
    const trigger = page.getByRole('button', { name: /^Board date,/ });
    const picker = page.getByRole('region', { name: 'Board date navigator' });
    const reference = page.getByRole('region', { name: 'Reference color palette' });
    const frame = locator => locator.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.color, css.border, css.borderRadius, css.padding, css.boxShadow];
    });
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 640 });
      await page.emulateMedia({ colorScheme: 'light' });
      await trigger.click();
      const light = await frame(picker);
      assert.deepEqual(light, await frame(reference));
      await page.evaluate(() => document.documentElement.style.setProperty('--agentic-control-border-width', '3px'));
      for (const element of [picker, reference]) {
        assert.equal(await element.evaluate(node => getComputedStyle(node).borderTopWidth), '3px');
      }
      await page.evaluate(() => document.documentElement.style.removeProperty('--agentic-control-border-width'));
      await page.emulateMedia({ colorScheme: 'dark' });
      const dark = await frame(picker);
      assert.deepEqual(dark, await frame(reference));
      assert.notEqual(dark[0], light[0]);
      const bounds = await picker.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width && bounds.y >= 0 && bounds.y + bounds.height <= 640);
      await page.mouse.click(1, 1);
      assert.equal(await picker.isVisible(), true);
      await trigger.press('Escape');
      assert.equal(await picker.isVisible(), false);
    }
    await trigger.click();
    assert.deepEqual(await picker.getByRole('columnheader').allTextContents(), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    assert.equal(await picker.getByRole('button', { name: '2024-03-05' }).isDisabled(), true);
    assert.equal(await picker.getByRole('button', { name: /colou?r/i }).count(), 0);
    assert.equal(await picker.getByRole('slider').count(), 0);
    await page.evaluate(() => {
      document.addEventListener('click', event => event.preventDefault(), { capture: true, once: true });
    });
    await picker.getByRole('button', { name: '2024-03-04' }).click();
    assert.equal(await page.locator('body').getAttribute('data-value'), null);
    assert.equal(await picker.isVisible(), true);
    await picker.getByRole('button', { name: 'Close', exact: true }).click();
    assert.equal(await picker.isVisible(), false);
    assert.equal(await trigger.evaluate(node => node === document.activeElement), true);
    await trigger.click();
    await picker.getByRole('button', { name: '2024-03-01' }).press('ArrowLeft');
    assert.equal(await picker.getByRole('table').getAttribute('aria-label'), '2024-02');
    assert.equal(await page.locator(':focus').getAttribute('data-date'), '2024-02-29');
    await page.keyboard.press('Enter');
    assert.equal(await trigger.locator('time').getAttribute('datetime'), '2024-02-29');
    assert.equal(await page.locator('body').getAttribute('data-value'), '2024-02-29');
    assert.equal(await picker.isVisible(), false);
    await trigger.click();
    const month = picker.getByRole('textbox', { name: 'Month (YYYY-MM)' });
    const edge = locator => locator.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.borderTopWidth, css.borderTopColor];
    });
    await month.press('ArrowLeft');
    for (const [theme, color] of [['light', 'oklch(0.623 0.214 259.815)'], ['dark', 'oklch(0.707 0.165 254.624)']]) {
      await page.emulateMedia({ colorScheme: theme });
      for (const label of ['Reference choice', 'Autosave', 'Current file']) {
        assert.deepEqual(await edge(page.getByRole('button', { name: label, exact: true })), ['1px', color]);
      }
      await month.press('ArrowLeft');
      assert.deepEqual(await edge(month), ['1px', color]);
      for (const label of ['Inherited text field', 'Inherited select']) {
        const field = page.getByLabel(label);
        await field.focus();
        assert.deepEqual(await edge(field), ['1px', color]);
      }
      await month.press('ArrowLeft');
      assert.equal(await month.evaluate(node => getComputedStyle(node).outlineColor), color);
    }
    await month.fill('2024-13');
    await month.press('Enter');
    assert.deepEqual(await month.evaluate(node => {
      const css = getComputedStyle(node);
      const width = css.getPropertyValue('--agentic-control-border-width').trim();
      return [css.borderTopWidth, css.outlineWidth, css.outlineOffset, css.boxShadow, width];
    }), ['1px', '1px', '-1px', 'none', '1px']);
    assert.equal(await month.getAttribute('aria-invalid'), 'true');
    assert.ok(await month.evaluate(node => {
      const css = getComputedStyle(node);
      return css.borderTopColor === css.outlineColor && css.borderTopColor !== 'oklch(0.707 0.165 254.624)';
    }));
    await month.fill('2023-12');
    await month.press('Enter');
    assert.equal(await picker.getByRole('table').getAttribute('aria-label'), '2023-12');
    assert.equal(await month.getAttribute('aria-invalid'), null);
    await picker.getByRole('button', { name: 'Clear date' }).click();
    assert.equal(await page.locator('body').getAttribute('data-value'), '');
  } finally {
    await browser.close();
  }
});
