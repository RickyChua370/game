// Plays the story, the tutorial and Level 1, and captures screenshots: node scripts/screenshot.mjs [out-dir]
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

const next = (page) => page.locator('.story-actions .btn.green').click();
const skip = (page) => page.locator('.story-actions .btn.ghost').click();
/** Type a name and pick the nth party. */
async function newGame(page, n, name) {
  await page.locator('.name-field input').fill(name);
  await page.locator('.party-card').nth(n).click();
}
// ---- Desktop: new game, story, tutorial, then Level 1 to Level 2 ----
{
  const { ctx, page } = await open({ width: 1440, height: 900 });
  await page.locator('.party-card').first().click();
  await shot(page, '01-new-game');
  await newGame(page, 0, 'Nurul');
  await shot(page, '02-story-photo', 600);
  await next(page);
  await shot(page, '03-story-graduation');
  await next(page);
  await shot(page, '04-story-zul');
  await next(page);
  await shot(page, '05-story-flood');
  await next(page);

  // Tutorial: gotong-royong on the drain, a contractor for the pothole, then listen.
  await shot(page, '06-tutorial-drain', 900);
  await page.locator('.scene .pin.tut').dispatchEvent('click');
  await shot(page, '07-tutorial-gotong');
  await page.locator('.choice.method.tut').click();
  await page.locator('.scene .pin.tut').dispatchEvent('click');
  await page.locator('.choice.method.tut').click();
  await shot(page, '08-tutorial-listen');
  await page.locator('.dock button.tut').click();
  await shot(page, '09-tutorial-aduan');
  await page.locator('.complaints li.tut .btn').click();
  await page.locator('.choice.method:not([disabled])').first().click();

  // The tape.
  await shot(page, '10-tape-intro', 600);
  await next(page);
  await shot(page, '11-tape-speech', 600);
  await next(page);
  await next(page);
  await shot(page, '12-tape-hopes-line', 600);
  await next(page);
  await next(page);
  await shot(page, '13-tape-vision');
  await next(page);
  await shot(page, '14-level1', 900);

  await page.locator('.report-card').waitFor({ timeout: 10000 });
  await shot(page, '15-quarter-report', 300);
  await closeReport(page);
  if (await page.locator('.coach .dr-close').count()) await page.locator('.coach .dr-close').click();

  await dock(page, 'Wawasan');
  await shot(page, '16-vision');
  await dock(page, 'Wawasan');

  // Play until the goals are done. Capture the first complaint that is outside the branch's power.
  let outsideShot = false;
  for (let q = 0; q < 16 && !(await page.locator('.level-btn').count()); q++) {
    await closeReport(page);
    if (!outsideShot && await page.locator('.scene .pin.outside').count()) {
      await dock(page, 'Aduan');
      await shot(page, '17-aduan-outside');
      await page.locator('.complaints .btn', { hasText: 'Escalate' }).first().click();
      await shot(page, '18-outside-complaint');
      await page.keyboard.press('Escape');
      await dock(page, 'Aduan');
      outsideShot = true;
    }
    await fixAll(page);
    await page.waitForTimeout(2000);
  }
  await closeReport(page);
  await shot(page, '19-goals-done');
  await page.locator('.level-btn').click();
  await shot(page, '20-level-up');
  await page.locator('.levelup .btn').click();

  await page.locator('.dock button', { hasText: 'Party HQ' }).click();
  await shot(page, '21-party-hq');
  await page.keyboard.press('Escape');

  // Saved: a reload resumes paused at Level 2.
  await page.waitForTimeout(2500);
  await page.reload();
  await shot(page, '22-reloaded', 900);
  const level = await page.locator('.party-logo i').textContent();
  if (level !== '2') errors.push(`after reload expected level 2, got ${level}`);

  // Credits, then the old Level 3 screen from the menu.
  await page.locator('.menu-btn').click();
  await page.locator('.menu button', { hasText: 'Credits' }).click();
  await shot(page, '23-credits');
  await page.locator('.credits .btn').click();
  await page.locator('.menu-btn').click();
  await page.locator('.menu button', { hasText: 'Level 3 prototype' }).click();
  await shot(page, '24-prototype', 900);
  await page.locator('.crumb button', { hasText: 'Malaysia' }).click();
  await shot(page, '25-country', 800);
  if (!outsideShot) errors.push('no outside complaint appeared during the Level 1 playthrough');
  await ctx.close();
}

// ---- Phone: 390 × 844 portrait, story in Bahasa Malaysia ----
{
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.locator('.lang button', { hasText: 'BM' }).click();
  await shot(page, '26-phone-new-game');
  await newGame(page, 2, 'Hafiz');
  await shot(page, '27-phone-story-bm', 600);
  await next(page);
  await shot(page, '28-phone-message-bm');
  await skip(page);
  await shot(page, '29-phone-tutorial-bm', 900);
  await page.locator('.coach .skip').click();
  await shot(page, '30-phone-tape-bm', 600);
  for (let i = 0; i < 5; i++) await next(page);
  await shot(page, '31-phone-tape-goals-bm', 300);
  await next(page);
  await shot(page, '32-phone-level1', 900);
  await dock(page, 'Wawasan');
  await shot(page, '33-phone-vision');
  await dock(page, 'Wawasan');
  for (let q = 0; q < 12 && !(await page.locator('.scene .pin.outside').count()); q++) {
    await closeReport(page);
    if (await page.locator('.coach .dr-close').count()) await page.locator('.coach .dr-close').click();
    await fixAll(page);
    await page.waitForTimeout(2000);
  }
  await closeReport(page);
  await page.locator('.scene .pin.outside').first().dispatchEvent('click');
  await shot(page, '34-phone-outside');
  await ctx.close();
}

// ---- Laptop: 1366 × 640 (browser bars take the rest) ----
{
  const { ctx, page } = await open({ width: 1366, height: 640 });
  await newGame(page, 3, 'Jason');
  await next(page);
  await shot(page, '35-laptop-story', 600);
  await next(page);
  await next(page);
  await next(page);
  await shot(page, '36-laptop-tutorial', 900);
  await page.locator('.coach .skip').click();
  for (let i = 0; i < 5; i++) await next(page);
  await shot(page, '37-laptop-tape-goals', 300);
  await next(page);
  await shot(page, '38-laptop-1366x640', 900);
  await ctx.close();
}

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
