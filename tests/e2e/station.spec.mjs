import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const prefix = 'nitzanim_v1_';
const idea = 'נזמין חברות לסדנת קוד ביום חמישי';
const key = 'station03_manifesto';
const complete = 'station03_complete';
const base = process.env.LIVE_URL || '/';
const facilitatorPin = '6042';
const fixtureDigest = createHash('sha256').update(facilitatorPin).digest('hex');
let errors, posts;

test.beforeEach(async ({page}) => {
  errors = []; posts = [];
  await page.route('**/js/race-assist.js', async route => {
    const response = await route.fetch({ maxRedirects: 0 });
    const source = await response.text();
    const body = source.replace(/(const digest = ')[a-f0-9]{64}/, `$1${fixtureDigest}`);
    expect(response.ok() && body !== source).toBeTruthy();
    await route.fulfill({ response, body });
  });
  // Synthetic responses only: running against LIVE_URL never creates a test row.
  await page.route('**/rest/v1/race_progress**', async route => {
    if (route.request().method() === 'POST') { posts.push(route.request().postDataJSON()); await route.fulfill({status:201}); return; }
    await route.fulfill({json:Array.from({length:7},(_,i)=>({id:i+1,team_name:'קבוצת דוגמה',station:i===6?3:i+1}))});
  });
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', error => errors.push(error.message));
});
test.afterEach(() => { expect(errors, 'unexpected console or page errors').toEqual([]); });

const storage = (page, suffix) => page.evaluate(k => localStorage.getItem(k), prefix + suffix);
async function localReady(page) {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.locator('#topics button').first()).toBeAttached();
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
async function reverse(page) {
  if (!(await page.locator('#reverse').count())) return;
  await expect(page.locator('#reverse')).toBeVisible();
  await page.locator('#reverse-tone').selectOption('inspiring');
  await page.locator('#reverse-value').selectOption('creativity');
  await page.locator('#reverse-audience').selectOption('staff');
  await page.getByRole('button', {name:'בדקו את הניחוש'}).click();
  await expect(page.locator('#reverse-feedback')).toContainText('יותר מפרומפט אחד');
}
async function openBuilder(page) {
  const details = page.locator('#builder-options');
  if (await details.count() && await details.getAttribute('open') === null) await details.locator('summary').click();
}
async function generate(page) {
  await openBuilder(page);
  await page.locator('#tone').selectOption('bold');
  await page.locator('#audience').selectOption('staff');
  await page.getByRole('checkbox', {name: 'יצירתיות', exact: true}).check();
  await page.locator('#topics button').first().click();
  await page.locator('#draft').fill(idea);
  await expect(page.locator('#prompt-preview')).toContainText(idea);
  await page.getByRole('button', {name: /צרו מניפסט/}).click();
  await expect(page.locator('#statement')).toContainText(idea);
}

test('after six local completions show the standings link instead of a ticking clock', async ({ page, context }) => {
  const observedPosts = [];
  context.on('request', request => { if (request.method() === 'POST') observedPosts.push(request.url()); });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('finish-fixture')) return;
    sessionStorage.setItem('finish-fixture', '1');
    const key = 'nitzanim_v1_';
    localStorage.setItem(key + 'team_name', 'צוות בדיקת תצוגה');
    localStorage.setItem(key + 'hub_registered_team', 'צוות בדיקת תצוגה');
    localStorage.setItem(key + 'start_time', String(Date.now() - 10000));
    for (let i = 1; i <= 5; i++) localStorage.setItem(key + `station0${i}_complete`, i % 2 ? '1' : 'true');
  });
  await page.goto(base);
  const clock = page.locator('#race-timer'), saved = page.locator('#race-local-finish');
  await expect(clock).toBeVisible();
  await expect(saved).toBeHidden();
  const prior = await clock.textContent();
  await expect.poll(() => clock.textContent(), { timeout: 4000 }).not.toBe(prior);
  await page.evaluate(() => {
    localStorage.setItem('nitzanim_v1_station06_complete', '1');
    window.dispatchEvent(new Event('race:station-complete'));
  });
  await expect(clock).toBeHidden();
  await expect(saved.getByRole('status')).toHaveText('6 מתוך 6 שמורות במכשיר. את הזמן לדירוג בדקו בחיבור לרשת:');
  await expect(saved.getByRole('link', { name: 'לוח התוצאות' })).toHaveAttribute('href', 'https://nitzanim-learning.github.io/nitzanim-race-hub/scoreboard.html');
  await expect(page.locator('[data-race-entry-summary]')).not.toContainText('הזמן רץ');
  expect(await page.evaluate(() => localStorage.getItem('nitzanim_v1_hub_finished_at'))).toBeNull();
  await page.reload();
  await expect(saved).toBeVisible();
  await expect(clock).toBeHidden();
  const helper = await context.newPage();
  const helperURL = new URL('finish-test-helper.html', page.url()).href;
  await helper.route(helperURL, route => route.fulfill({contentType:'text/html', body:'<title>Same-origin test helper</title>'}));
  await helper.goto(helperURL);
  await helper.evaluate(() => localStorage.removeItem('nitzanim_v1_station06_complete'));
  await expect(clock).toBeVisible();
  await expect(saved).toBeHidden();
  await helper.evaluate(() => localStorage.setItem('nitzanim_v1_station06_complete', 'true'));
  await expect(clock).toBeHidden();
  await expect(saved).toBeVisible();
  await helper.close();
  expect(observedPosts.filter(url => url.includes('/rest/v1/race_progress'))).toEqual([]);
});

test('builder, PNG, dialogue, approved string, progress, refresh and flight mode', async ({page, context}, info) => {
  await context.addInitScript(({prefix}) => {
    if (!localStorage.getItem(prefix + 'start_time')) localStorage.setItem(prefix + 'start_time', '1780000000000');
    if (!localStorage.getItem(prefix + 'team_name')) localStorage.setItem(prefix + 'team_name', 'צוות בדיקה');
    localStorage.setItem(prefix + 'hub_registered_team', 'צוות בדיקה');
    if (!localStorage.getItem(prefix + 'station02_complete')) localStorage.setItem(prefix + 'station02_complete', 'true');
  }, {prefix});
  const requests = [];
  page.on('request', request => requests.push(`${request.method()} ${request.url()} ${request.postData() || ''}`));
  await page.goto(base);
  await localReady(page);
  await layout(page);
  await expect(page.locator('#route-count')).toHaveText('1 מתוך 6 הושלמו');
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-pressed', 'false');
  await axe(page);
  if (process.env.CAPTURE) await page.screenshot({path: `/downloads/station03-${info.project.name}.png`});
  await page.locator('#sound-toggle').click();
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-pressed', 'false');
  if (await page.locator('#start-task').count()) {
    for (const selector of ['#staff-trigger','#start-task','.value-options label','#builder-options summary','#draft-form button[type="submit"]']) {
      const box = await page.locator(selector).first().boundingBox();
      expect(box?.width, selector).toBeGreaterThanOrEqual(44);
      expect(box?.height, selector).toBeGreaterThanOrEqual(44);
    }
    if (await page.locator('#offline-status').getAttribute('hidden') !== null) {
      await expect(page.locator('.offline-start')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText(/אין קליטה|בלי קליטה|מצב טיסה/);
    }
    await expect(page.locator('.value-options label').first().locator('.choice-state')).toBeVisible();
    await expect(page.locator('#staff-hint')).toContainText('לחיצה ארוכה');
    await page.locator('#start-task').click();
    await expect(page.locator('#desk-title')).toBeFocused();
  }
  const wasOpen = await page.locator('#route').getAttribute('open') !== null;
  await page.locator('#route summary').click();
  if (wasOpen) await expect(page.locator('#route')).not.toHaveAttribute('open');
  else await expect(page.locator('#route')).toHaveAttribute('open', '');
  await page.locator('#route summary').click();
  await generate(page);
  if (await page.locator('#advanced').count()) {
    await expect(page.locator('#try-ai')).toBeHidden();
    await page.locator('#advanced summary').click();
    await expect(page.locator('#try-ai')).toBeVisible();
    await expect(page.locator('#model-note')).toContainText('120 עד 400');
    await page.locator('#advanced summary').click();
  }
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
  if (await page.locator('#reverse').count()) {
    await expect(page.locator('#finish-button')).toBeDisabled();
    await expect(page.locator('#reverse-required')).toContainText('בדקו ניחוש אחד');
  }
  await reverse(page);
  await page.locator('#finish-button').click();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  const practice = page.locator('[data-station-practice]');
  const startAtCompletion = await storage(page, 'start_time');
  await expect(practice).toBeVisible();
  const written = posts.length;
  await practice.locator('summary').click();
  await expect(practice).toContainText('מגבלה מדידה');
  await practice.locator('[data-practice-skip]').click();
  await expect(practice).not.toHaveAttribute('open', '');
  expect(posts).toHaveLength(written);
  expect(await storage(page, 'start_time')).toBe(startAtCompletion);

  await layout(page); await axe(page);
  if (await page.locator('#offline-status').getAttribute('hidden') !== null) await expect(page.locator('#pass')).not.toContainText(/אין קליטה|בלי קליטה|מצב טיסה/);
  await expect(page.locator('#next-station')).toHaveAttribute('href', 'https://nitzanim-learning.github.io/nitzanim-race-hub/');
  await expect(page.locator('#route-count')).toHaveText('2 מתוך 6 הושלמו');
  expect(await storage(page, key)).toBe(saved);
  expect(await storage(page, complete)).toBe('true');
  if (await page.locator('#reverse').count()) await expect.poll(() => posts).toEqual([{team_name:'צוות בדיקה',station:3}]);
  expect(await storage(page, 'station02_complete')).toBe('true');
  expect(await storage(page, 'team_name')).toBe('צוות בדיקה');
  expect(await storage(page, 'start_time')).toBe('1780000000000');
  expect(requests.some(r => r.includes(idea) || r.includes(encodeURIComponent(idea)))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#topics button').first()).toBeAttached();
  await expect(page.locator('#draft')).toHaveValue(idea);
  await expect(page.locator('#statement')).toHaveText(saved);
  await expect(page.locator('#pass-code')).toBeVisible();
  await openBuilder(page);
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
  await page.locator('#staff-form button[type=submit]').click();
  await expect(page.locator('#staff-error')).toBeVisible();
  if (process.env.CAPTURE) await page.screenshot({path: `/downloads/station03-gate-${info.project.name}.png`});
  expect(await storage(page, complete)).toBeNull();
  await page.keyboard.press('Escape');
  await expect(page.locator('#staff-trigger')).toBeFocused();
  await openGate(page);
  await pin.fill(facilitatorPin);
  await page.locator('#staff-form button[type=submit]').click();
  const v5 = await page.locator('#staff-menu').count();
  if (v5) {
    await expect(page.locator('#staff-menu')).toBeVisible();
    await expect(page.locator('#pass')).toBeHidden();
    expect(posts).toEqual([]);
    expect(await storage(page, complete)).toBeNull();
    await axe(page);
    await page.locator('#staff-demo').click();
    await expect(page.locator('#demo')).toBeVisible();
    await page.locator('[data-demo-stage="finish"]').click();
    await expect(page.locator('#demo-preview')).toContainText('שום דבר לא נרשם');
    await axe(page);
    expect(posts).toEqual([]);
    expect(await storage(page, complete)).toBeNull();
    expect(await storage(page, key)).toBeNull();
    await page.locator('#demo-exit').click();
    await openGate(page);
    await pin.fill(facilitatorPin);
    await page.locator('#staff-form button[type=submit]').click();
    await page.locator('#staff-release').click();
    await expect.poll(() => posts).toEqual([{team_name:'קבוצה',station:3}]);
  }
  await expect(page.locator('#staff')).toBeHidden();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  expect(await storage(page, complete)).toBe(v5 ? 'true' : null);
  expect(await storage(page, key)).toBeNull();
  await generate(page);
  await page.locator('#confirm-again').check();
  await page.locator('#save-button').click();
  expect(await storage(page, complete)).toBe('true');
  expect(await storage(page, key)).toContain(idea);
});


test('V5 compares versions, restores them offline, offers a bonus, and skips trivia to the race map', async ({page, context}, info) => {
  await page.goto(base);
  test.skip(!(await page.locator('#compare-range').count()), 'V5 integration does not activate until the shell changes');
  await localReady(page);
  await expect(page.locator('#global-finish')).toHaveText('קבוצה אחת כבר סיימה את המרוץ');
  await expect(page.locator('#race-timer')).toBeHidden();
  await page.getByRole('button',{name:/צרו מניפסט/}).click();
  const before = await page.locator('#statement').textContent();
  if (await page.locator('#compare-jump').count()) {
    await expect(page.locator('#compare-instruction')).toBeVisible();
    await page.locator('#compare-jump').click();
    await expect(page.locator('#tone')).toBeFocused();
  }
  await page.locator('#tone').selectOption('bold');
  await page.getByRole('button',{name:/צרו מניפסט/}).click();
  await expect(page.locator('#comparison')).toBeVisible();
  await expect(page.locator('#compare-before-visual')).toHaveText(before);
  await expect(page.locator('#comparison-choices')).toHaveText('שיניתן בחירה אחת: סגנון: מעורר השראה (לפני); נועז (אחרי)');
  const after = await page.locator('#compare-after').textContent();
  await page.getByRole('button',{name:/צרו מניפסט/}).click();
  await expect(page.locator('#repeat-note')).toContainText('הטקסט לא השתנה. ההשוואה האחרונה נשארה.');
  await expect(page.locator('#compare-after')).toHaveText(after);
  if (process.env.CAPTURE) {
    await page.locator('#repeat-note').evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.screenshot({path:`/downloads/station03-repeat-${info.project.name}.png`});
  }
  const sliderDetails = page.locator('#slider-options');
  if (await sliderDetails.count()) await sliderDetails.locator('summary').click();
  const slider = page.locator('#compare-range');
  await slider.focus(); await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext','אחרי בלבד');
  await slider.fill('50');
  const readable = page.locator('.compare-readable');
  if (await sliderDetails.count()) await expect(readable).toHaveAttribute('open', '');
  else await readable.locator('summary').click();
  await expect(page.locator('#compare-before')).toHaveText(before);
  await expect(page.locator('#compare-before')).toBeVisible();
  if (await sliderDetails.count()) await sliderDetails.locator('summary').click();
  else await readable.locator('summary').click();
  await reverse(page);
  await axe(page); await layout(page);
  if (process.env.CAPTURE) {
    await page.locator('#comparison').screenshot({path:`/downloads/station03-v5-compare-${info.project.name}.png`});
    await page.locator('#reverse').screenshot({path:`/downloads/station03-v5-reverse-${info.project.name}.png`});
  }
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#comparison')).toBeVisible();
  await expect(page.locator('#compare-before-visual')).toHaveText(before);
  await expect(page.locator('#comparison-choices')).toHaveText('שיניתן בחירה אחת: סגנון: מעורר השראה (לפני); נועז (אחרי)');
  await expect(page.locator('#global-finish')).toBeHidden();
  const editor = page.locator('#editor-game');
  await editor.locator(':scope > summary').click();
  const editorialOptions = editor.locator('#editor-options button');
  await editorialOptions.first().click();
  await expect(editorialOptions.first()).toHaveAttribute('aria-pressed','true');
  await expect(editor.locator('#editor-feedback')).toContainText('מי עושה מה ומתי');
  await editorialOptions.nth(1).click();
  await expect(editorialOptions.first()).toHaveAttribute('aria-pressed','false');
  await expect(editor.locator('#editor-feedback')).toContainText('זמן, פעולה ולמי פונות');
  if (process.env.CAPTURE_EDITOR) {
    await editor.evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.screenshot({path:`/downloads/manifesto-editor-${info.project.name}.png`,animations:'disabled'});
  }
  await editor.locator('#editor-next').click();
  await expect(editorialOptions.first()).toBeFocused();
  await expect(editor.locator('#editor-situation')).toContainText('2 מתוך 3');
  await editorialOptions.first().press('Enter');
  await expect(editor.locator('#editor-feedback')).toContainText('שמעתן את כולן');
  await editor.locator('#editor-next').click();
  await expect(editor.locator('#editor-situation')).toContainText('3 מתוך 3');
  await editorialOptions.nth(2).click();
  await expect(editor.locator('#editor-feedback')).toContainText('בלי להבטיח');
  const lab = editor.locator('#action-lab');
  await lab.locator(':scope > summary').click();
  const originalRaceStart = await storage(page,'start_time');
  await lab.locator('#action-do').fill('נקיים סבב של דקה');
  await lab.locator('#action-when').fill('ביום חמישי');
  await lab.locator('#action-proof').fill('נשמע רעיון מכל אחת');
  await lab.getByRole('button',{name:'הציגו את כרטיס הניסוי'}).click();
  await expect(lab.locator('#action-lab-preview')).toBeVisible();
  await expect(lab.locator('#action-view-step')).toHaveText('נקיים סבב של דקה');
  await expect(lab.locator('#action-view-time')).toHaveText('ביום חמישי');
  await expect(lab.locator('#action-view-signal')).toHaveText('נשמע רעיון מכל אחת');
  const peer = lab.locator('#peer-read');
  await expect(peer.locator('#peer-revision')).toBeHidden();
  await expect(peer).not.toHaveAttribute('open', '');
  await peer.locator(':scope > summary').click();
  const checks = peer.getByRole('checkbox');
  await checks.nth(0).check();
  await checks.nth(1).check();
  await peer.getByRole('button',{name:'הציעו את הצעד הבא'}).click();
  await expect(peer.getByRole('status')).toContainText('נדע שזה הצליח');
  await peer.getByRole('button',{name:'חזרו לשורה שכדאי לחדד'}).click();
  await expect(lab.locator('#action-proof')).toBeFocused();
  await lab.getByRole('button',{name:'הציגו את כרטיס הניסוי'}).click();
  await expect(lab.getByRole('status').first()).toContainText('לא השתנתה עדיין');
  await expect(peer.locator('#peer-revision')).toBeHidden();
  await lab.locator('#action-proof').fill('כל אחת תציע לפחות רעיון אחד');
  await lab.getByRole('button',{name:'הציגו את כרטיס הניסוי'}).click();
  await expect(peer.locator('#peer-revision-heading')).toBeFocused();
  await expect(peer.locator('#peer-revision-before')).toHaveText('נשמע רעיון מכל אחת');
  await expect(peer.locator('#peer-revision-after')).toHaveText('כל אחת תציע לפחות רעיון אחד');
  await expect(checks.first()).not.toBeChecked();
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('כל אחת תציע לפחות רעיון אחד');
  if(process.env.CAPTURE_REVISION){
    await peer.locator('#peer-revision').evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.screenshot({path:`/downloads/manifesto-revision-${info.project.name}.png`,animations:'disabled'});
  }
  await checks.nth(0).check();
  await checks.nth(1).check();
  await checks.nth(2).check();
  await peer.getByRole('button',{name:'הציעו את הצעד הבא'}).click();
  await expect(peer.getByRole('status')).toContainText('החליפו תפקידים');
  if(process.env.CAPTURE_PEER){
    await peer.evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.screenshot({path:`/downloads/manifesto-peer-${info.project.name}.png`,animations:'disabled'});
  }
  expect(await storage(page,'start_time')).toBe(originalRaceStart);
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('נקיים סבב של דקה');
  if(process.env.CAPTURE_ACTION){
    await lab.locator('#action-lab-preview').evaluate(n=>n.scrollIntoView({block:'center'}));
    await page.screenshot({path:`/downloads/manifesto-action-${info.project.name}.png`,animations:'disabled'});
  }
  await lab.locator('#action-when').fill('');
  await expect(lab.locator('#action-lab-preview')).toBeHidden();
  await expect(peer).toBeHidden();
  await expect(peer.locator('#peer-revision-before')).toBeEmpty();
  await expect(peer.locator('#peer-revision-after')).toBeEmpty();
  await lab.getByRole('button',{name:'נקו את הכרטיס'}).click();
  await expect(lab.locator('#action-do')).toHaveValue('');
  await axe(page); await layout(page);
  await expect(page.locator('#compare-after')).toHaveText(after);
  await expect(page.locator('#pass')).toBeHidden();
  await page.locator('#confirm').check();
  await page.locator('#finish-button').click();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  expect(posts).toEqual([]);
  await expect(page.locator('.letter-seal')).toHaveText('צ');
  await page.locator('.bonus summary').click();
  await page.locator('#bonus-roll').click();
  const first = await page.locator('#bonus-style').textContent();
  await page.locator('#bonus-roll').click();
  await expect(page.locator('#bonus-style')).not.toHaveText(first);
  if (process.env.CAPTURE) await page.locator('#pass').screenshot({path:`/downloads/station03-v5-pass-${info.project.name}.png`});
  await context.setOffline(false);
  await page.route('**/nitzanim-race-hub/',route=>route.fulfill({body:'race map'}));
  await page.locator('#next-station').click();
  await expect(page.getByRole('dialog',{name:'טריוויה בעשר שניות'})).toBeVisible();
  await axe(page);
  await page.locator('#trivia-answers button').first().click();
  await expect(page.locator('#trivia-feedback')).not.toBeEmpty();
  await page.locator('#trivia-skip').click();
  await expect(page).toHaveURL(/nitzanim-race-hub/);
});

test('short keyboard input opens facilitator dialog and the form offers layered hints', async ({page}) => {
  await page.addInitScript(() => sessionStorage.setItem('nitzanim_v1_station03_splash','1'));
  await page.goto(base);
  await localReady(page);
  const trigger = page.locator('#staff-trigger');
  for (const key of ['Enter','Space']) {
    await trigger.press(key);
    await expect(page.locator('#staff')).toBeVisible({timeout:600});
    await expect(page.locator('#staff-pin')).toBeFocused();
    await page.keyboard.press('Escape');
  }
  await page.clock.install();
  await page.locator('input[name=value]').last().check();
  const hint = page.locator('#desk #station-hint');
  await expect(hint).toBeHidden();
  await page.clock.fastForward(181000);
  await hint.locator('button').click();
  await expect(hint.locator('[role=status]')).toContainText('רגע אמיתי');
  await hint.locator('button').click();
  await expect(hint.locator('[role=status]')).toContainText('בשבוע הבא');
});


test('shared facilitator PIN reveals one step without completing or saving a manifesto', async ({page}) => {
  await page.goto(base);
  await localReady(page);
  await page.locator('#desk .race-assist-button').click();
  const dialog = page.locator('.race-assist-dialog');
  await dialog.locator('input').fill('1111');
  await dialog.locator('button[type=submit]').click();
  await expect(dialog.getByRole('status')).toContainText('הקוד לא מתאים');
  await expect(page.locator('#results')).toBeHidden();
  await dialog.locator('input').fill(facilitatorPin);
  await dialog.locator('button[type=submit]').click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#results')).toBeVisible();
  await expect(page.locator('#pass')).toBeHidden();
  await expect(page.locator('[data-station-practice]')).toBeHidden();
  expect(await storage(page, complete)).toBeNull();
  expect(await storage(page, key)).toBeNull();
  expect(posts).toEqual([]);
});
