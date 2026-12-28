// Plays through Level 1 and captures screenshots: node scripts/screenshot.mjs [out-dir]
// Uses ?tick=4 (4 s per quarter) so the run takes about a minute.
import { chromium } from 'playwright';
import fs from 'node:fs';

const out = process.argv[2] || 'screenshots';
fs.mkdirSync(out, { recursive: true });
const url = 'file://' + process.cwd() + '/dist/index.html?tick=4';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const errors = [];

async function open(viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url);
  await page.waitForTimeout(800);
  return { ctx, page };
}
const shot = async (page, name, wait = 400) => {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${out}/${name}.png` });
};
const dock = (page, label) => page.locator('.dock button', { hasText: label }).click();
const closeReport = async (page) => { if (await page.locator('.report-card .dr-close').count()) await page.locator('.report-card .dr-close').click(); };

/** Fix or escalate every open complaint with the first method that is available. */
async function fixAll(page) {
  await dock(page, 'Aduan');
  for (let i = 0; i < 6; i++) {
    const fix = page.locator('.complaints .btn', { hasText: /^(Fix|Escalate)$/ }).first();
    if (!(await fix.count())) break;
    await fix.click();
    const m = page.locator('.choice.method:not([disabled])').first();
    if (await m.count()) await m.click();
    else { await page.keyboard.press('Escape'); break; }
  }
  if (await page.locator('.drawer').count()) await dock(page, 'Aduan');
}

// ---- Desktop: first launch to Level 2 ----
{
  const { ctx, page } = await open({ width: 1440, height: 900 });
  await shot(page, '01-choose-party');
  await page.locator('.party-card').first().click();
  await shot(page, '02-welcome');
  await page.locator('.welcome .btn').click();
  await shot(page, '03-level1', 900);

  await page.locator('.scene .pin').first().dispatchEvent('click');
  await shot(page, '04-complaint');
  await page.locator('.choice.method:not([disabled])').first().click();
  await dock(page, 'Aduan');
  await shot(page, '05-aduan');
  await dock(page, 'Aduan');

  await page.locator('.report-card').waitFor({ timeout: 10000 });
  await shot(page, '06-quarter-report', 300);
  await closeReport(page);

  await dock(page, 'Butiran');
  await shot(page, '07-details');
  await dock(page, 'Butiran');

  // Play until the goals are done. Capture the first complaint that is outside the branch's power.
  let outsideShot = false;
  for (let q = 0; q < 14 && !(await page.locator('.level-btn').count()); q++) {
    await closeReport(page);
    if (!outsideShot && await page.locator('.scene .pin.outside').count()) {
      await dock(page, 'Aduan');
      await shot(page, '19-aduan-outside');
      await page.locator('.complaints .btn', { hasText: 'Escalate' }).first().click();
      await shot(page, '20-outside-complaint');
      await page.keyboard.press('Escape');
      await dock(page, 'Aduan');
      outsideShot = true;
    }
    await fixAll(page);
    await page.waitForTimeout(2000);
  }
  await closeReport(page);
  await shot(page, '08-goals-done');
  await page.locator('.level-btn').click();
  await shot(page, '09-level-up');
  await page.locator('.levelup .btn').click();

  await page.locator('.dock button', { hasText: 'Party HQ' }).click();
  await shot(page, '10-party-hq');
  await page.keyboard.press('Escape');

  // Saved: a reload resumes paused at Level 2.
  await page.waitForTimeout(2500);
  await page.reload();
  await shot(page, '11-reloaded', 900);
  const level = await page.locator('.party-logo i').textContent();
  if (level !== '2') errors.push(`after reload expected level 2, got ${level}`);

  // The old Level 3 screen is still reachable from the menu.
  await page.locator('.menu-btn').click();
  await page.locator('.menu button', { hasText: 'Level 3 prototype' }).click();
  await shot(page, '12-prototype', 900);
  await page.locator('.crumb button', { hasText: 'Malaysia' }).click();
  await shot(page, '13-country', 800);
  if (!outsideShot) errors.push('no outside complaint appeared during the Level 1 playthrough');
  await ctx.close();
}

// ---- Phone: 390 × 844 portrait ----
{
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.locator('.party-card').nth(2).click();
  await page.locator('.welcome .btn').click();
  await shot(page, '14-phone-level1', 900);
  await page.locator('.scene .pin').first().dispatchEvent('click');
  await shot(page, '15-phone-complaint');
  await page.locator('.choice.method:not([disabled])').first().click();
  await dock(page, 'Aduan');
  await shot(page, '16-phone-aduan');
  await dock(page, 'Aduan');
  await page.locator('.report-card').waitFor({ timeout: 10000 });
  await shot(page, '17-phone-report', 300);
  await closeReport(page);
  for (let q = 0; q < 30 && !(await page.locator('.scene .pin.outside').count()); q++) { await closeReport(page); await page.waitForTimeout(1000); }
  await closeReport(page);
  await page.locator('.scene .pin.outside').first().dispatchEvent('click');
  await shot(page, '21-phone-outside');
  await ctx.close();
}

// ---- Laptop: 1366 × 640 (browser bars take the rest) ----
{
  const { ctx, page } = await open({ width: 1366, height: 640 });
  await page.locator('.party-card').nth(3).click();
  await page.locator('.welcome .btn').click();
  await shot(page, '18-laptop-1366x640', 900);
  await ctx.close();
}

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
