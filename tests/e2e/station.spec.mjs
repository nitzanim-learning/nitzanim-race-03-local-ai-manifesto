import {test, expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const base=process.env.LIVE_URL || '/';
const key='nitzanim_v1_';
const pin='6042';
const sampleDigest=createHash('sha256').update(pin).digest('hex');
const paths={map:'https://nitzanim-learning.github.io/nitzanim-race-hub/',standings:'https://nitzanim-learning.github.io/nitzanim-race-hub/scoreboard.html'};
let posts, pageErrors;
test.beforeEach(async({page,context})=>{
  posts=[]; pageErrors=[];
  page.on('pageerror', e=>pageErrors.push(e.message));
  const allowed=new URL(base, 'http://127.0.0.1');
  await context.route('**/*', async route=>{
    const url=new URL(route.request().url());
    if (url.pathname.endsWith('/rest/v1/race_progress')) {
      if (route.request().method()==='POST') posts.push(route.request().postDataJSON());
      return route.fulfill({status:201,body:''});
    }
    if (url.pathname.endsWith('/rest/v1/race_teams')) {
      if(route.request().method()!=='POST') return route.fulfill({json:[]});
      return route.fulfill({status:201,json:[{...route.request().postDataJSON(),started_at:new Date(Date.now()-5000).toISOString()}]});
    }
    if (url.href.startsWith(paths.map)) return route.fulfill({body:'<title>מפת מרוץ לבדיקה</title><h1 id="stations-heading">מפת מרוץ לבדיקה</h1>'});
    if (url.hostname!==allowed.hostname) return route.abort();
    return route.continue();
  });
  await page.route('**/js/race-assist.js',async route=>{
    const response=await route.fetch({maxRedirects:0});
    const original=await response.text();
    const body=original.replace(/(const digest = ')[a-f0-9]{64}/,`$1${sampleDigest}`);
    expect(response.ok()&&body!==original).toBeTruthy();
    await route.fulfill({response,body});
  });
});
test.afterEach(()=>expect(pageErrors,'page errors').toEqual([]));
const option=(page,id)=>page.locator(`[data-card="${id}"]`);
async function setup(page){
  await page.goto(base);
  await expect(page).toHaveTitle(/מעבדת הפתרונות/);
  await expect(option(page,'floor')).toBeVisible();
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
}
async function select(page,...options){for(const id of options) await option(page,id).click();}
async function advance(page){await page.locator('#next-stage').click();await expect(page.locator('#planner-title')).toBeFocused();}
async function axe(page){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(result.violations.map(({id,nodes})=>({id,nodes:nodes.map(n=>n.target)}))).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
}
async function capture(page, info, name, ref){
  if(!process.env.CAPTURE_REPLACEMENT)return;
  if(ref) await page.locator(ref).evaluate(node=>node.scrollIntoView({block:'start'}));
  await page.screenshot({path:`/downloads/design-lab-${name}-${info.project.name}.png`,animations:'disabled'});
}

test('build, revise, and save the existing race completion once',async({page},info)=>{
  await setup(page);
  await axe(page);
  await capture(page,info,'home');
  await page.locator('#start-task').press('Enter');
  await expect(page.locator('#planner-title')).toBeFocused();
  await page.locator('#check').click();
  await expect(page.locator('#review-list')).toContainText('חסר: מעבר פנוי וברור');
  await expect(page.locator('#next-stage')).toBeHidden();
  await select(page,'floor','cards','table','guide');
  await page.locator('#check').click();
  await expect(page.locator('#review-list')).toContainText('חרגתן ב־1 יחידות');
  await expect(page.locator('#next-stage')).toBeHidden();
  await option(page,'guide').press('Enter');
  await page.locator('#check').click();
  await expect(page.locator('#check-title')).toBeFocused();
  await expect(page.locator('#next-stage')).toBeVisible();
  await advance(page);
  await expect(page.locator('#twist')).toContainText('אסור להדביק סרט');
  await page.locator('#check').click();
  await expect(page.locator('#review-list')).toContainText('מסירים את המסלול');
  await expect(page.locator('#finish-button')).toBeHidden();
  await select(page,'floor','cards','sign');
  await expect(option(page,'floor')).toBeDisabled();
  await page.locator('#check').click();
  await expect(page.locator('#finish-button')).toBeVisible();
  await axe(page);
  await capture(page,info,'revise','#planner-title');
  await capture(page,info,'result','#review');
  await page.locator('#finish-button').click();
  await expect(page.locator('#pass-title')).toBeFocused();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await expect(page.locator('.letter-hint')).toContainText('צ');
  await expect.poll(()=>posts).toEqual([{station:3,team_name:'קבוצה'}]);
  await page.reload();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  expect(posts).toHaveLength(1);
  await page.locator('#route summary').click();
  await expect(page.locator('#route-count')).toHaveText('1 מתוך 6 שמורות במכשיר');
  await expect(page.locator('#route-stops li')).toHaveCount(6);
  await capture(page,info,'pass','#pass');
  await page.locator('#next-station').click();
  const trivia=page.locator('#trivia');
  await expect(trivia).toBeVisible();
  await expect(trivia.locator('.race-return-map')).toHaveAttribute('href',`${paths.map}#stations-heading`);
  await trivia.locator('[data-trivia="right"]').click();
  await expect(trivia.getByRole('status')).toContainText('שינוי בתנאים');
  await trivia.getByText('דלגו והמשיכו למפה').click();
  await expect(page).toHaveURL(paths.map);
});

test('existing resilient solution works offline, session draft restores, no duplicate',async({page,context})=>{
  await setup(page);
  await select(page,'sign','table');
  await page.locator('#check').click(); await advance(page);
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#twist')).toBeVisible();
  await expect(option(page,'sign')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#offline-status')).toBeVisible();
  await page.locator('#check').click(); await page.locator('#finish-button').press('Enter');
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  expect(posts).toEqual([]);
  await page.reload(); await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await context.setOffline(false);
  await expect(page.locator('#offline-status')).toBeHidden();
  expect(posts).toEqual([]);
});

test('legacy completions persist and old personal text remains untouched',async({page})=>{
  await page.addInitScript(({key})=>{
    localStorage.setItem(key+'station03_complete','true');
    localStorage.setItem(key+'station03_pass','1');
    localStorage.setItem(key+'station03_manifesto','טקסט ישן לבדיקה');
  },{key});
  await page.goto(base);
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await expect(page.locator('#planner')).toBeHidden();
  await expect(page.getByText('טקסט ישן לבדיקה')).toHaveCount(0);
  expect(await page.evaluate(k=>localStorage.getItem(k+'station03_manifesto'),key)).toBe('טקסט ישן לבדיקה');
  expect(posts).toEqual([]);
});

test('official racing clock ticks at five and stops at six with the standings link',async({page})=>{
  await page.addInitScript(({key})=>{
    if (sessionStorage.getItem('timing-fixture')) return;
    sessionStorage.setItem('timing-fixture','1');
    localStorage.setItem(key+'team_name','צוות בדיקה');
    localStorage.setItem(key+'hub_registered_team','צוות בדיקה');
    localStorage.setItem(key+'start_time',String(Date.now()-10000));
    for(let i=1;i<=6;i++)if(i!==3)localStorage.setItem(key+`station0${i}_complete`,'true');
  },{key});
  await setup(page);
  const clock=page.locator('#race-timer');
  await expect(clock).toBeVisible();
  const time=await clock.textContent();
  await expect.poll(()=>clock.textContent()).not.toBe(time);
  await select(page,'table','sign');
  await page.locator('#check').click();
  await advance(page);
  await page.locator('#check').click();
  await expect(clock).toBeVisible();
  await page.locator('#finish-button').click();
  await expect(clock).toBeHidden();
  await expect(page.locator('#race-local-finish a')).toHaveAttribute('href',paths.standings);
  await expect(page.locator('#race-local-finish-status')).toContainText('6 מתוך 6 שמורות במכשיר');
  await expect.poll(()=>posts).toEqual([{station:3,team_name:'צוות בדיקה'}]);
  await page.reload();
  await expect(clock).toBeHidden();
  await expect(page.locator('#race-local-finish')).toBeVisible();
  expect(posts).toHaveLength(1);
});

test('facilitator demo isolated; paper fallback and explicit release are separate',async({page},info)=>{
  await setup(page);
  await page.locator('#staff-trigger').click();
  await expect(page.locator('#staff')).toBeHidden();
  await page.locator('#staff-trigger').press('Enter');
  await expect(page.locator('#staff')).toBeVisible();
  await page.locator('#staff-pin').fill('0000');
  await page.locator('#staff-form').getByRole('button',{name:'פתחו תפריט'}).click();
  await expect(page.locator('#staff-error')).toContainText('הקוד לא תאם');
  await page.locator('#staff-pin').fill(pin);
  await page.locator('#staff-form').getByRole('button',{name:'פתחו תפריט'}).click();
  await page.locator('#staff-demo').click();
  await expect(page.locator('#demo')).toBeVisible();
  await expect(page.locator('#demo .race-return-map')).toBeVisible();
  expect(posts).toEqual([]);
  await page.locator('#demo').getByRole('button',{name:'חזרו לפעילות'}).click();
  await expect(page.locator('#pass')).toBeHidden();
  await expect(page.locator('#budget-used')).toHaveText('0 מתוך 5');
  await expect(page.locator('#paper-kit')).toBeHidden();
  await page.emulateMedia({media:'print'});
  await expect(page.locator('#paper-kit')).toBeVisible();
  await expect(page.locator('#paper-cards li')).toHaveCount(6);
  await expect(page.locator('#planner')).toBeHidden();
  const pdf=await page.pdf({path:process.env.CAPTURE_REPLACEMENT?`/downloads/design-lab-print-${info.project.name}.pdf`:undefined,preferCSSPageSize:true});
  expect(pdf.toString('latin1')).toMatch(/\/Type\s*\/Pages\s*\/Count\s*1\b|\/Count\s*1\b/);
  await page.emulateMedia({media:'screen'});
  await page.locator('#staff-trigger').press('Enter');
  await page.locator('#staff-pin').fill(pin);
  await page.locator('#staff-form').getByRole('button',{name:'פתחו תפריט'}).click();
  await page.locator('#staff-release').click();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await expect.poll(()=>posts).toHaveLength(1);
});

test('registered nickname and permanent QR-map path stay available',async({page})=>{
  await setup(page);
  await page.locator('[data-race-entry-summary]').click();
  await page.locator('#race-entry-name').fill('צוות תערוכה');
  await page.getByRole('button',{name:'הרשמה לדירוג והתחלת השעון'}).click();
  await expect(page.locator('#race-timer')).toBeVisible();
  await expect(page.locator('[data-race-entry-summary]')).toContainText('הזמן רץ');
  await expect(page.locator('#pass')).toBeHidden();
  await page.locator('body > .race-return-map').click();
  await expect(page).toHaveURL(`${paths.map}#stations-heading`);
  expect(posts).toEqual([]);
});

test('only the new compact shell is in the build',async()=>{
  const sw=await readFile(new URL('../../sw.js',import.meta.url),'utf8');
  expect(sw).toContain('design-lab-v4');
  expect(sw).not.toMatch(/transformers|model-worker|race03-model-runtime/);
});

test('the paper instructions are readable without JavaScript',async({browser},info)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport: info.project.use.viewport});
  try {
    const page=await context.newPage();
    const url=process.env.LIVE_URL || process.env.PAPER_TEST_URL || 'http://127.0.0.1:8123';
    await context.route('**/*', route=>new URL(route.request().url()).origin===new URL(url).origin ? route.continue() : route.abort());
    await page.goto(url);
    await expect(page.locator('#paper-kit')).toBeVisible();
    await expect(page.locator('#paper-cards li')).toHaveCount(6);
    await expect(page.locator('#planner')).toBeHidden();
    await expect(page.locator('body > .race-return-map')).toBeVisible();
  } finally { await context.close(); }
});

test('optional four-unit round after pass is playable offline with no race side effects',async({page,context},info)=>{
  await page.addInitScript(({key})=>{
    if(sessionStorage.getItem('bonus-fixture'))return;
    sessionStorage.setItem('bonus-fixture','1');
    localStorage.setItem(key+'station03_complete','true');
    localStorage.setItem(key+'station03_pass','1');
    localStorage.setItem(key+'team_name','מעבדת בדיקה');
    localStorage.setItem(key+'hub_registered_team','מעבדת בדיקה');
    localStorage.setItem(key+'start_time',String(Date.now()-10000));
  },{key});
  await page.goto(base);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const summary=page.locator('#bonus-round summary');
  const card=id=>page.locator(`[data-bonus-card="${id}"]`);
  const code=page.locator('#pass-code');
  const clock=page.locator('#race-timer');
  const state=()=>page.evaluate(()=>Object.entries(localStorage).filter(([key])=>key.startsWith('nitzanim_v1_')).sort());
  await expect(code).toHaveText('NIZ-3R6');
  await expect(page.locator('#next-station')).toBeVisible();
  await expect(page.locator('#bonus-round')).not.toHaveAttribute('open');
  await expect(page.locator('#bonus-cards button')).toHaveCount(0);
  await expect(summary).toHaveText('אחרי המרוץ: אתגר רשות ב־4 יחידות');
  await expect(summary).toBeVisible();
  const stored=await state();
  await context.setOffline(true);
  const response=await page.reload({waitUntil:'domcontentloaded'});
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(page.locator('#offline-status')).toBeVisible();
  await summary.press('Enter');
  await expect(page.locator('#bonus-cards button')).toHaveCount(4);
  await expect(page.locator('#bonus-round')).toContainText('אם שעון המרוץ פועל, הוא ממשיך לספור');
  await page.locator('#bonus-check').click();
  await expect(page.locator('#bonus-feedback li')).toHaveCount(3);
  await card('sign').click(); await card('table').click();
  await expect(page.locator('#bonus-cost')).toHaveText('5 מתוך 4');
  await page.locator('#bonus-check').click();
  await expect(page.locator('#bonus-feedback')).toContainText('התקציב הוא 4 יחידות. בחרתן 5.');
  await card('sign').press('Enter'); await card('cards').click(); await card('arrow').click();
  await expect(card('arrow')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#bonus-cost')).toHaveText('4 מתוך 4');
  await page.locator('#bonus-check').click();
  await expect(page.locator('#bonus-result')).toHaveText('עובד! כל שלוש הדרישות נכנסות ב־4 יחידות.');
  await expect(page.locator('#bonus-result')).toBeFocused();
  await expect(code).toHaveText('NIZ-3R6');
  const tick=await clock.textContent();
  await expect.poll(()=>clock.textContent()).not.toBe(tick);
  await expect(page.locator('body > .race-return-map')).toHaveAttribute('href',`${paths.map}#stations-heading`);
  await axe(page);
  await capture(page,info,'bonus-personal-plan','#bonus-round');
  await capture(page,info,'bonus-personal-result','#bonus-cards');
  await page.locator('#bonus-reset').click();
  await expect(card('cards')).toBeFocused();
  await expect(card('arrow')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#bonus-review')).toBeHidden();
  expect(await state()).toEqual(stored);
  expect(posts).toEqual([]);
});

test('a single player can replay both checks and finish the bonus without recording race completion', async ({page},info)=>{
  await page.addInitScript(()=>{
    localStorage.setItem('nitzanim_v1_station03_complete','true');
    localStorage.setItem('nitzanim_v1_station03_pass','1');
    sessionStorage.setItem('nitzanim_v1_station03_design_lab',JSON.stringify({stage:1,cards:['guide']}));
  });
  await page.goto(base);
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
  await page.getByRole('link',{name:'בדיקה לבד במכשיר אחד'}).click();
  await expect(page).toHaveURL(/\?solo=1$/);
  await expect(page.locator('#solo-active')).toBeVisible();
  await expect(page.locator('#stage-index')).toHaveText('1 / 2');
  await expect(page.locator('#budget-used')).toHaveText('0 מתוך 5');
  const state=()=>page.evaluate(()=>[localStorage.getItem('nitzanim_v1_station03_complete'),localStorage.getItem('nitzanim_v1_station03_pass'),localStorage.getItem('nitzanim_v1_start_time'),sessionStorage.getItem('nitzanim_v1_station03_design_lab')]);
  const before=await state();
  await select(page,'table','sign');
  await page.locator('#check').click();
  await advance(page);
  await page.locator('#check').click();
  await page.locator('#finish-button').click();
  await expect(page.locator('#pass-title')).toBeFocused();
  await expect(page.locator('#pass-title')).toHaveText('בדיקת המעבדה הושלמה');
  await expect(page.locator('#pass-code')).toBeHidden();
  await expect(page.locator('.letter-hint')).toBeHidden();
  await page.locator('#bonus-round summary').click();
  for(const id of ['table','cards','arrow']) await page.locator(`[data-bonus-card="${id}"]`).click();
  await page.locator('#bonus-check').click();
  await expect(page.locator('#bonus-result')).toContainText('עובד!');
  if(process.env.SOLO_CAPTURE) {
    await page.locator('#pass-title').evaluate(node=>node.scrollIntoView({block:'start'}));
    await page.screenshot({path:`/downloads/station03-solo-${info.project.name}.png`,animations:'disabled'});
  }
  expect(await state()).toEqual(before);
  expect(posts).toEqual([]);
  await page.getByRole('link',{name:'חזרה למסלול הקבוצתי'}).click();
  await expect(page.locator('#pass-code')).toHaveText('NIZ-3R6');
});
