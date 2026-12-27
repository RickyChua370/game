// Captures game screenshots: node scripts/screenshot.mjs [out-dir]
import { chromium } from 'playwright';
import fs from 'node:fs';

const out = process.argv[2] || 'screenshots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = async (name, wait = 400) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
};

await page.goto('file://' + process.cwd() + '/dist/index.html');
await shot('01-state', 1500);

// The raid pin sits inside a pan/zoom layer, so fire the click directly.
await page.locator('.scene .pin.raid').dispatchEvent('click');
await shot('02-raid-event');
await page.locator('.choice').nth(1).click();
await shot('03-raid-outcome');
await page.getByRole('button', { name: 'Continue' }).click();

// Build housing, fast-track the flood pond, then show the PPK overlay.
await page.locator('.build-list button', { hasText: 'RM 45' }).click();
await page.waitForTimeout(300);
await page.locator('.construction .btn.blue').first().click();
await page.waitForTimeout(800);
await page.locator('.overlays button', { hasText: 'PPK influence' }).click();
await shot('04-ppk-overlay', 500);
await page.locator('.overlays button', { hasText: 'Normal' }).click();

await page.locator('.crumb button', { hasText: 'Malaysia' }).click();
await shot('05-country', 800);

await page.locator('.dock button', { hasText: 'Party HQ' }).click();
await shot('06-party-hq');
await page.keyboard.press('Escape');

for (const id of ['perikanan', 'gps']) {
  await page.selectOption('.dev-switch select', id);
  await shot(`07-start-${id}`, 900);
}

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
