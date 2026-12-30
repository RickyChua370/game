// Plays character creation, the story, the tutorial and Level 1, and captures screenshots:
// node scripts/screenshot.mjs [out-dir]. Uses ?tick=4 (4 s per quarter) so a run takes about a minute.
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

/** Character creation: identity, Dad's party, home state. */
async function createCharacter(page, { name, gender = 'Female', community = 'Malay', sub = null, party = 0, rename = null, state = 'Selangor' }) {
  await page.locator('.name-field input').fill(name);
  await page.locator('.chip', { hasText: gender }).first().click();
  await page.locator('.chip', { hasText: community }).first().click();
  if (sub) await page.locator('.chips-row.sub .chip', { hasText: sub }).click();
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card').nth(party).click();
  if (rename) await page.locator('.name-field input').fill(rename);
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card', { hasText: state }).click();
  await page.locator('.wiz-actions .btn.green').click();
}

/** Answer with the nth choice in the current scene. */
const choose = (page, n) => page.locator('.story-choices .choice').nth(n).click();

// ---- Desktop: character creation, story with choices, tutorial, then Level 1 to Level 2 ----
{
  const { ctx, page } = await open({ width: 1440, height: 900 });
  await page.locator('.name-field input').fill('Nurul');
  await page.locator('.chip', { hasText: 'Female' }).first().click();
  await page.locator('.chip', { hasText: 'Malay' }).first().click();
  await shot(page, '01-new-game');
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card').nth(0).click();
  await shot(page, '02-new-party');
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card', { hasText: 'Selangor' }).click();
  await page.locator('.wiz-actions .btn.green').click();

  // Opening: convocation, "Why me?", the rival, the news, home, the tape.
  await shot(page, '03-story-convo', 600);
  await choose(page, 1);
  await shot(page, '04-story-not-ready');
  await next(page);
  await shot(page, '05-story-rival', 600);
  await page.locator('.rival-name input').fill('Iskandar');
  await shot(page, '05b-story-rival-named', 300);
  await choose(page, 0);
  await shot(page, '06-story-news', 500);
  await next(page);
  await shot(page, '07-story-home', 600);
  await next(page);

  // The tape: four paragraphs (Dad coughs on page 2), then the five visions.
  await shot(page, '08-tape-speech', 600);
  await next(page);
  await shot(page, '09-tape-cough', 500);
  await next(page);
  await shot(page, '10-tape-hopes-line', 500);
  await next(page);
  await next(page);
  await shot(page, '11-tape-vision', 500);
  await next(page);

  // Tutorial: gotong-royong on the drain, a contractor for the pothole, then listen.
  await shot(page, '12-tutorial-drain', 900);
  await page.locator('.scene .pin.tut').dispatchEvent('click');
  await shot(page, '13-tutorial-gotong');
  await page.locator('.choice.method.tut').click();
  await page.locator('.scene .pin.tut').dispatchEvent('click');
  await page.locator('.choice.method.tut').click();
  await shot(page, '14-tutorial-listen');
  await page.locator('.dock button.tut').click();
  await shot(page, '15-tutorial-aduan');
  await page.locator('.complaints li.tut .btn').click();
  await page.locator('.choice.method:not([disabled])').first().click();

  // The tutorial is done: the clock starts and Dad points at the goals.
  await shot(page, '16-level1', 1200);

  await page.locator('.report-card').waitFor({ timeout: 15000 });
  await shot(page, '17-quarter-report', 300);
  await closeReport(page);
  if (await page.locator('.coach .dr-close').count()) await page.locator('.coach .dr-close').click();

  await dock(page, 'Wawasan');
  await shot(page, '18-vision');
  await dock(page, 'Wawasan');

  // Play until the goals are done. Capture the first complaint that is outside the branch's power.
  let outsideShot = false;
  for (let q = 0; q < 16 && !(await page.locator('.level-btn').count()); q++) {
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
  await shot(page, '21-goals-done');
  await page.locator('.level-btn').click();
  await shot(page, '22-level-up');
  await page.locator('.levelup .btn').click();

  await page.locator('.dock button', { hasText: 'Party HQ' }).click();
  await shot(page, '23-party-hq');
  await page.keyboard.press('Escape');

  // Saved: a reload resumes paused at Level 2.
  await page.waitForTimeout(2500);
  await page.reload();
  await shot(page, '24-reloaded', 900);
  const level = await page.locator('.party-logo i').textContent();
  if (level !== '2') errors.push(`after reload expected level 2, got ${level}`);

  // Credits, then the old Level 3 screen from the menu.
  await page.locator('.menu-btn').click();
  await page.locator('.menu button', { hasText: 'Credits' }).click();
  await shot(page, '25-credits');
  await page.locator('.credits .btn').click();
  await page.locator('.menu-btn').click();
  await page.locator('.menu button', { hasText: 'Level 3 prototype' }).click();
  await shot(page, '26-prototype', 900);
  await page.locator('.crumb button', { hasText: 'Malaysia' }).click();
  await shot(page, '27-country', 800);
  if (!outsideShot) errors.push('no outside complaint appeared during the Level 1 playthrough');
  await ctx.close();
}

// ---- Phone: 390 × 844 portrait, Iban player, story in Bahasa Malaysia ----
{
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.locator('.lang button', { hasText: 'BM' }).click();
  await page.locator('.name-field input').fill('Hafiz');
  await page.locator('.chip', { hasText: 'Male' }).first().click();
  await page.locator('.chip', { hasText: 'Other Bumiputera' }).click();
  await page.locator('.chips-row.sub .chip', { hasText: 'Iban' }).click();
  await shot(page, '28-phone-new-game');
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card').nth(2).click();
  await page.locator('.wiz-actions .btn.green').click();
  await page.locator('.party-card', { hasText: 'Sarawak' }).click();
  await page.locator('.wiz-actions .btn.green').click();

  await shot(page, '29-phone-convo-bm', 600);
  await choose(page, 0);
  await next(page);
  await shot(page, '30-phone-rival-bm', 500);
  await choose(page, 1);
  await shot(page, '31-phone-news-bm', 400);
  await next(page);
  await shot(page, '32-phone-home-bm', 500);
  await next(page);
  await shot(page, '33-phone-tape-bm', 500);
  for (let i = 0; i < 4; i++) await next(page);
  await shot(page, '34-phone-tape-goals-bm', 400);
  await next(page);

  await shot(page, '35-phone-tutorial-bm', 900);
  await page.locator('.coach .skip').click();
  await shot(page, '36-phone-level1', 900);
  await dock(page, 'Wawasan');
  await shot(page, '37-phone-vision');
  await dock(page, 'Wawasan');
  for (let q = 0; q < 12 && !(await page.locator('.scene .pin.outside').count()); q++) {
    await closeReport(page);
    if (await page.locator('.coach .dr-close').count()) await page.locator('.coach .dr-close').click();
    await fixAll(page);
    await page.waitForTimeout(2000);
  }
  await closeReport(page);
  await page.locator('.scene .pin.outside').first().dispatchEvent('click');
  await shot(page, '38-phone-outside');
  await ctx.close();
}

// ---- Laptop: 1366 × 640 (browser bars take the rest) ----
{
  const { ctx, page } = await open({ width: 1366, height: 640 });
  await createCharacter(page, { name: 'Jason', gender: 'Male', community: 'Chinese', party: 3, state: 'Sarawak' });
  await shot(page, '39-laptop-story', 600);
  await choose(page, 0);
  await next(page);
  await choose(page, 1);
  await next(page);
  await next(page);
  for (let i = 0; i < 4; i++) await next(page);
  await shot(page, '40-laptop-tape-goals', 400);
  await next(page);
  await shot(page, '41-laptop-tutorial', 900);
  await page.locator('.coach .skip').click();
  await shot(page, '42-laptop-1366x640', 900);
  await ctx.close();
}

console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
