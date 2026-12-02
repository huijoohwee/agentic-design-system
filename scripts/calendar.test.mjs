import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { chromium } from 'playwright';

test('The shared date navigator uses ISO calendar dates and follows the page theme', async () => {
  const executablePath = process.env.CHROME_PATH;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
    const assets = new Set(['/calendar.mjs', '/calendar.css', '/color.js', '/rich-text.css', '/toolbar-icons.js', '/icons.json', '/vendor/shared-ui-profile.css']);
    await page.route('http://localhost/**', route => {
      const { pathname } = new URL(route.request().url());
      if (!assets.has(pathname)) {
        return route.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><html lang="en">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="color-scheme" content="light dark">
          <link rel="stylesheet" href="/vendor/shared-ui-profile.css"><link rel="stylesheet" href="/calendar.css">
          <script type="module">
          import {createCalendarNavigator} from '/calendar.mjs';
          const calendar = createCalendarNavigator(document, {
            label: 'Board date', value: '2024-03-01', max: '2024-03-04', optional: true,
            onSelect: day => { document.body.dataset.value = day; },
            onAccentChange: accent => { document.body.dataset.accent = accent; },
          });
          document.body.append(calendar.element);
          </script>
          <body></body>` });
      }
      const types = { mjs: 'text/javascript', js: 'text/javascript', json: 'application/json', css: 'text/css' };
      return readFile(new URL('../site' + pathname, import.meta.url)).then(body =>
        route.fulfill({ contentType: types[pathname.split('.').at(-1)], body }));
    });
    await page.goto('http://localhost/');
    const trigger = page.locator('.agentic-calendar-trigger');
    await trigger.click();
    const picker = page.getByRole('region', { name: 'Board date navigator' });
    const light = await picker.evaluate(node => getComputedStyle(node).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark' });
    assert.notEqual(await picker.evaluate(node => getComputedStyle(node).backgroundColor), light);
    const { x, y, width, height } = await picker.boundingBox();
    assert.ok(x >= 0 && x + width <= 320 && y >= 0 && y + height <= 640);
    assert.deepEqual(await picker.getByRole('columnheader').allTextContents(), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    assert.equal(await picker.getByRole('button', { name: '2024-03-05' }).isDisabled(), true);
    await picker.getByRole('button', { name: 'Calendar colour' }).click();
    const palette = page.getByRole('region', { name: 'Board date colour palette' });
    assert.ok(await palette.getByRole('slider', { name: 'Hue' }).isVisible());
    await palette.getByRole('button', { name: 'Choose #22c55e' }).click();
    assert.equal(await palette.getByRole('spinbutton', { name: 'Green' }).inputValue(), '197');
    const hex = palette.getByRole('textbox', { name: 'Hex colour' });
    await hex.fill('#123456');
    assert.equal(await page.locator('body').getAttribute('data-accent'), '#123456');
    await palette.getByRole('button', { name: 'Done' }).click();
    assert.equal(await palette.isVisible(), false);
    const selectedDate = picker.getByRole('button', { name: '2024-03-01' });
    assert.match(await selectedDate.evaluate(node => getComputedStyle(node).boxShadow), /rgb\(18, 52, 86\)/u);
    await picker.getByRole('button', { name: 'Calendar colour' }).click();
    await palette.getByRole('button', { name: 'Use theme colour' }).click();
    assert.equal(await page.locator('body').getAttribute('data-accent'), '');
    await page.keyboard.press('Escape');
    assert.equal(await palette.isVisible(), false);
    assert.equal(await picker.isVisible(), true);
    await picker.getByRole('button', { name: '2024-03-01' }).press('ArrowLeft');
    assert.equal(await picker.getByRole('table').getAttribute('aria-label'), '2024-02');
    assert.equal(await page.locator(':focus').getAttribute('data-date'), '2024-02-29');
    await page.keyboard.press('Enter');
    assert.equal(await trigger.locator('time').getAttribute('datetime'), '2024-02-29');
    assert.equal(await page.locator('body').getAttribute('data-value'), '2024-02-29');
    assert.equal(await picker.isVisible(), false);
    await trigger.click();
    const month = picker.getByRole('textbox', { name: 'Month (YYYY-MM)' });
    await month.fill('2024-13');
    await month.press('Enter');
    assert.equal(await month.getAttribute('aria-invalid'), 'true');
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
