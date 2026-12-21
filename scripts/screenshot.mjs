// Captures prototype screenshots: node scripts/screenshot.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';

const out = 'screenshots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto('file://' + process.cwd() + '/dist/index.html');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/01-main.png` });

await page.locator('.raid-alert').click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/02-raid-event.png` });
await page.locator('.choice').nth(1).click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/03-raid-outcome.png` });
await page.getByRole('button', { name: 'Continue' }).click();
await page.waitForTimeout(300);

await page.locator('.map-views button', { hasText: 'Malaysia' }).click();
await page.waitForTimeout(700);
await page.locator('.pj-marker').dispatchEvent('click');
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/04-all-malaysia.png` });

await page.locator('.party-badge').click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/05-party-hq.png` });
await page.keyboard.press('Escape');
await page.mouse.click(5, 450);

await page.selectOption('.dev-switch select', 'gps');
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/06-start-gps.png` });

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
