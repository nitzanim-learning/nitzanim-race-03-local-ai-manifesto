import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const prefix = 'nitzanim_v1_';
const idea = 'נזמין חברות לסדנת קוד ביום חמישי';
const key = 'station03_manifesto';
const complete = 'station03_complete';
const base = process.env.LIVE_URL || '/';
const facilitatorPin = process.env.STATION_TEST_PIN || String(2900 + 12);
let errors;

test.beforeEach(async ({page}) => {
  errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', error => errors.push(error.message));
});
test.afterEach(() => { expect(errors, 'unexpected console or page errors').toEqual([]); });

const storage = (page, suffix) => page.evaluate(k => localStorage.getItem(k), prefix + suffix);
async function localReady(page) {
  await expect(page.locator('#offline-status')).toContainText('התחנה מוכנה');
  await expect(page.locator('#topics')).toBeVisible();
}
async function layout(page) {
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}
async function axe(page) {
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(result.violations.map(v => ({id: v.id, nodes: v.nodes.map(n => ({target: n.target, why: n.failureSummary}))}))).toEqual([]);
}
async function openGate(page) {
  const trigger = page.getByRole('button', {name: /גישת מדריכה/});
  await trigger.focus();
  await page.keyboard.down('Space');
  await expect(page.getByRole('dialog', {name: 'מעבר למדריכה'})).toBeVisible({timeout: 3500});
  await page.keyboard.up('Space');
}
async function generate(page) {
  await page.locator('#tone').selectOption('bold');
  await page.locator('#audience').selectOption('staff');
  await page.getByLabel('יצירתיות', {exact: true}).check();
  await page.locator('#topics button').first().click();
  await page.locator('#draft').fill(idea);
  await expect(page.locator('#prompt-preview')).toContainText(idea);
  await page.getByRole('button', {name: /צרו מניפסט/}).click();
  await expect(page.locator('#statement')).toContainText(idea);
}

test('builder, PNG, dialogue, approved string, progress, refresh and flight mode', async ({page, context}, info) => {
  await context.addInitScript(({prefix}) => {
    if (!localStorage.getItem(prefix + 'start_time')) localStorage.setItem(prefix + 'start_time', '1780000000000');
    if (!localStorage.getItem(prefix + 'team_name')) localStorage.setItem(prefix + 'team_name', 'צוות בדיקה');
    if (!localStorage.getItem(prefix + 'station02_complete')) localStorage.setItem(prefix + 'station02_complete', 'true');
  }, {prefix});
  const requests = [];
  page.on('request', request => requests.push(`${request.method()} ${request.url()} ${request.postData() || ''}`));
  await page.goto(base);
  await localReady(page);
  await layout(page);
  await expect(page.locator('#route-count')).toHaveText('1 מתוך 6 הושלמו');
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#sound-toggle').click();
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-pressed', 'false');
  await axe(page);
  if (process.env.CAPTURE) await page.screenshot({path: `/downloads/station03-${info.project.name}.png`, fullPage: true});
  await page.locator('#route summary').click();
  await expect(page.locator('#route')).not.toHaveAttribute('open');
  await page.locator('#route summary').click();
  await generate(page);
  await page.getByRole('button', {name: 'פתחו את שאלת השיח'}).click();
  const dialog = page.getByRole('dialog', {name: 'רגע של שיח בקבוצה'});
  await expect(dialog).toContainText(await page.locator('#reflection').textContent());
  await axe(page);
  await dialog.getByRole('button').click();
  await expect(page.getByRole('button', {name: 'פתחו את שאלת השיח'})).toBeFocused();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  expect(download.suggestedFilename()).toBe('nitzanim-manifesto.png');
  const png = await readFile(await download.path());
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080,1080]);
  const saved = await page.locator('#statement').textContent();
  expect(await storage(page, key)).toBeNull();
  await page.locator('#confirm').check();
  await page.locator('#finish-button').click();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await expect(page.locator('#pass a')).toHaveAttribute('href', '../nitzanim-race-04-external-wall/');
  await expect(page.locator('#route-count')).toHaveText('2 מתוך 6 הושלמו');
  expect(await storage(page, key)).toBe(saved);
  expect(await storage(page, complete)).toBe('true');
  expect(await storage(page, 'station02_complete')).toBe('true');
  expect(await storage(page, 'team_name')).toBe('צוות בדיקה');
  expect(await storage(page, 'start_time')).toBe('1780000000000');
  expect(requests.some(r => r.includes(idea) || r.includes(encodeURIComponent(idea)))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#topics')).toBeVisible();
  await expect(page.locator('#draft')).toHaveValue(idea);
  await expect(page.locator('#statement')).toHaveText(saved);
  await expect(page.locator('#pass-code')).toBeVisible();
  await page.locator('#tone').selectOption('inspiring');
  await page.getByRole('button', {name: /צרו מניפסט/}).click();
  await expect(page.locator('#statement')).toContainText('שינוי גדול מתחיל');
  expect(await storage(page, key)).toBe(saved);
  await layout(page);
});

test('facilitator hold, wrong PIN, focus management, successful early unlock does not complete', async ({page}, info) => {
  await page.goto(base);
  await localReady(page);
  await page.getByRole('button', {name: /גישת מדריכה/}).click();
  await expect(page.locator('#staff')).toBeHidden();
  await openGate(page);
  const pin = page.locator('#staff-pin');
  await expect(pin).toBeFocused();
  await axe(page);
  await pin.fill('9999');
  await page.getByRole('button', {name:'הצגת קוד'}).click();
  await expect(page.locator('#staff-error')).toBeVisible();
  if (process.env.CAPTURE) await page.screenshot({path: `/downloads/station03-gate-${info.project.name}.png`});
  expect(await storage(page, complete)).toBeNull();
  await page.keyboard.press('Escape');
  await expect(page.locator('#staff-trigger')).toBeFocused();
  await openGate(page);
  await pin.fill(facilitatorPin);
  await page.getByRole('button', {name:'הצגת קוד'}).click();
  await expect(page.locator('#staff')).toBeHidden();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  expect(await storage(page, complete)).toBeNull();
  expect(await storage(page, key)).toBeNull();
  await generate(page);
  await page.locator('#confirm-again').check();
  await page.locator('#save-button').click();
  expect(await storage(page, complete)).toBe('true');
  expect(await storage(page, key)).toContain(idea);
});
