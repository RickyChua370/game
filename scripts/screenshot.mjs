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
const dock = (label) => page.locator('.dock button', { hasText: label }).click();

// Build housing and fast-track the flood pond. That finishes the main mission.
await dock('Bina');
await shot('04-build-menu');
await page.locator('.build-list button', { hasText: 'RM 45' }).click();
await page.waitForTimeout(300);
await page.locator('.construction .btn.blue').first().click();
await page.waitForTimeout(800);

await dock('Misi');
await shot('05-missions');
await page.locator('.q-reward .btn').first().click();
await dock('Peti Masuk');
await shot('06-inbox');
await page.keyboard.press('Escape');

await page.locator('.overlays button', { hasText: 'PPK influence' }).click();
await shot('07-ppk-overlay', 500);
await page.locator('.overlays button', { hasText: 'Normal' }).click();

await page.locator('.crumb button', { hasText: 'Malaysia' }).click();
await shot('08-country', 800);

await dock('Party HQ');
await shot('09-party-hq');
await page.keyboard.press('Escape');

for (const id of ['perikanan', 'gps']) {
  await page.selectOption('.dev-switch select', id);
  await shot(`10-start-${id}`, 900);
}

// A 1366×768 laptop screen minus the browser's own bars.
await page.setViewportSize({ width: 1366, height: 640 });
await page.selectOption('.dev-switch select', 'pakat');
await shot('11-laptop-1366x640', 900);

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
