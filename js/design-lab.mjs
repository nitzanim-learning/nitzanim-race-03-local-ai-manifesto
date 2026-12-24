import { budget, cards, needs, checkPlan, bonusBudget, bonusCards, checkBonus } from './design-rules.mjs';

const by = id => document.getElementById(id);
const game = by('planner');
const solo = new URLSearchParams(location.search).get('solo') === '1';
if (solo) {
  by('solo-entry').hidden = true;
  by('solo-active').hidden = false;
  document.querySelector('[data-race-entry]').hidden = true;
  by('finish-button').textContent = 'סיום הבדיקה';
}
const prefix = 'nitzanim_v1_';
const doneKey = 'station03_complete';
const passKey = 'station03_pass';
const draftKey = 'nitzanim_v1_station03_design_lab';
const map = by('next-station').href;
const options = new Map();
let currentRound = 0;
let picked = [];
let assisted = false;
let doneHere = false;
let pending = false;
let lastPlan = null;
const read = key => { try { return localStorage.getItem(prefix + key) || ''; } catch { return ''; } };
const write = (key, value) => { try { localStorage.setItem(prefix + key, value); return true; } catch { return false; } };
const isDone = () => ['1', 'true'].includes(read(doneKey));
const make = (tag, text, parent) => { const node = document.createElement(tag); node.textContent = text; parent?.append(node); return node; };
const data = {"table": "https://dqskpereaqhyyqgpgmkz.supabase.co/rest/v1/race_progress", "key": "sb_publishable_a5njpQB-JT1mu4XW_8jHSw_cD2bUQ7f"};

function restoreDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
    if (solo || !draft || ![0, 1].includes(draft.stage) || !Array.isArray(draft.cards)) return;
    currentRound = draft.stage;
    picked = cards.filter(card => draft.cards.includes(card.id)).map(card => card.id);
  } catch { /* Optional session draft. */ }
}
function rememberDraft() {
  if (solo) return;
  try { sessionStorage.setItem(draftKey, JSON.stringify({stage:currentRound,cards:picked})); } catch { /* Can still play. */ }
}
function clearReview() {
  lastPlan = null;
  assisted = false;
  by('review').hidden = true;
  by('ready').hidden = true;
  by('stage-next').hidden = true;
  by('review-list').replaceChildren();
}
function render() {
  const result = checkPlan(picked, currentRound);
  const moved = currentRound === 1;
  by('stage-index').textContent = `${currentRound + 1} / 2`;
  by('stage-key').textContent = moved ? 'שלב 2 · מתקנות ובודקות שוב' : 'שלב 1 · מתכננות';
  by('planner-title').textContent = moved ? 'התאימו את העמדה לחדר החדש' : 'בחרו ציוד לעמדה';
  by('twist').hidden = !moved;
  by('budget-used').textContent = `${result.cost} מתוך ${budget}`;
  by('budget-used').dataset.over = String(result.cost > budget);
  for (const [id, element] of options) {
    const selected = picked.includes(id);
    const forbidden = id === 'floor' && moved;
    element.button.setAttribute('aria-pressed', String(selected));
    element.button.disabled = forbidden && !selected;
    element.state.textContent = forbidden ? (selected ? 'לא מותר כאן · לחצו להסרה' : 'לא מותר בחדר החדש') : (selected ? 'נבחר' : 'לבחירה');
  }
}
function check({help = false} = {}) {
  const result = checkPlan(picked,currentRound);
  lastPlan = result;
  assisted = help;
  by('review').hidden = false;
  const resultTitle = by('check-title');
  resultTitle.textContent = help ? 'המדריכה אישרה את השלב.' : result.ok ? 'התכנית מתאימה לכל שלוש הדרישות.' : 'יש מה לתקן. כך נראית הבדיקה:';
  const results = by('review-list');
  results.replaceChildren();
  if (!help) {
    if (result.cost > budget) make('li', `חרגתן ב־${result.cost-budget} יחידות. נסו להחליף קלף או להוציא אותו.`, results);
    if (result.blocked) make('li', 'מסירים את המסלול שמודבק לרצפה ועוברים לפתרון אחר למעבר.', results);
    for (const need of needs) {
      const missing = result.missing.includes(need);
      const li = make('li', `${missing ? 'חסר' : 'יש'}: ${need.label}. ${missing ? need.hint : ''}`.trim(), results);
      li.dataset.missing = String(missing);
    }
  }
  by('stage-next').hidden = currentRound !== 0 || !(result.ok || help);
  by('ready').hidden = currentRound !== 1 || !(result.ok || help);
  resultTitle.focus();
}
for (const need of needs) make('li', need.label, by('needs'));
for (const card of cards) {
  const button = make('button', '', by('cards'));
  button.type = 'button'; button.className = 'equipment'; button.dataset.card = card.id;
  const title = make('strong', card.title, button);
  const price = make('span', card.cost === 1 ? 'יחידה אחת' : `${card.cost} יחידות`, button); price.className = 'price';
  const detail = make('span', card.detail, button); detail.className = 'card-detail'; detail.id = `detail-${card.id}`;
  const state = make('span', '', button); state.className = 'card-state'; state.id = `state-${card.id}`;
  options.set(card.id, {button,state});
  button.addEventListener('click', () => {
    picked = picked.includes(card.id) ? picked.filter(id => id !== card.id) : [...picked,card.id];
    clearReview(); rememberDraft(); render();
    if (button.disabled) by('cards').querySelector(':enabled')?.focus();
  });
}
restoreDraft(); render(); game.hidden = false;
by('check').addEventListener('click', () => check());
by('reset').addEventListener('click', () => { picked = []; clearReview(); rememberDraft(); render(); by('cards').querySelector(':enabled')?.focus(); });
by('next-stage').addEventListener('click', () => {
  if (currentRound !== 0 || !(lastPlan?.ok || assisted) || by('stage-next').hidden) return;
  currentRound = 1; clearReview(); rememberDraft(); render(); by('planner-title').focus();
});
window.RaceAssist?.mount(by('check-actions'), {
  current: () => game.hidden || doneHere ? null : currentRound + 1,
  advance: () => check({help:true}),
  description: () => 'האישור מקדם את בדיקת השלב הזה בלבד. הוא לא רושם השלמה או זמן.',
});
function repaintRace() {
  let count = 0;
  for (const row of by('route-stops').children) {
    const saved = ['1','true'].includes(read(`station0${row.dataset.raceStation}_complete`));
    count += saved ? 1 : 0;
    row.dataset.saved = String(saved);
    const tag = row.querySelector('small') || make('small', '', row);
    tag.textContent = saved ? 'שמורה במכשיר' : 'לא מסומנת במכשיר';
  }
  by('route-count').textContent = `${count} מתוך 6 שמורות במכשיר`;
  const team = read('team_name');
  const start = team && team === read('hub_registered_team') ? Number(read('start_time')) : NaN;
  const valid = Number.isFinite(start) && start > 0 && start <= Date.now();
  const all = window.RaceFreeEntry?.showLocalFinish(valid);
  by('race-timer').hidden = !valid || all;
  if (!valid || all) by('race-elapsed').textContent = '';
  else {
    const total = Math.floor((Date.now()-start)/1000);
    by('race-elapsed').textContent = [Math.floor(total/3600),Math.floor(total/60)%60,total%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
}
function showPass(focus) {
  game.hidden = true;
  by('pass').hidden = false;
  by('start-task').href = '#pass-title';
  if (solo) {
    by('pass-eyebrow').textContent = 'תחנה 03 · בדיקה לבד';
    by('pass-title').textContent = 'בדיקת המעבדה הושלמה';
    by('pass-explain').textContent = 'שני החדרים נבדקו. לא נרשמה תוצאה ולא ניתן קוד מעבר.';
    by('pass-code').hidden = true;
    by('pass').querySelector('.letter-hint').hidden = true;
    by('start-task').textContent = 'לסיום הבדיקה';
  } else {
    by('pass-code').textContent = 'NIZ-3R6';
    by('start-task').textContent = 'לקוד המעבר';
  }
  if (focus) by('pass-title').focus();
}
function finish() {
  if (pending) return;
  pending = true;
  if (solo) { doneHere = true; showPass(true); return; }
  const commit = () => {
    const first = !isDone() && !doneHere;
    const saved = write(doneKey,'true');
    doneHere = true;
    if (saved) write(passKey,'1');
    showPass(true);
    if (!saved) make('p', 'לא הצלחנו לשמור את ההשלמה במכשיר. הראו את הקוד למדריכה.', by('pass'));
    window.dispatchEvent(new Event('race:station-complete'));
    if (first && saved && navigator.onLine) {
      const team = window.RaceFreeEntry?.progressTeam() || 'קבוצה';
      fetch(data.table, {method:'POST',headers:{apikey:data.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({team_name:team,station:3})}).catch(() => { /* Never blocks the local pass. */ });
    }
  };
  if (navigator.locks?.request) navigator.locks.request('nitzanim-v1-station03-completion', commit).catch(() => { pending=false; });
  else commit();
}
by('finish-button').addEventListener('click', () => {
  if (currentRound === 1 && (lastPlan?.ok || assisted) && !by('ready').hidden) finish();
});
const restored = () => !solo && isDone();
if (restored()) showPass(false);
const sync = () => { repaintRace(); by('offline-status').hidden = navigator.onLine; };
for (const event of ['online','offline','storage','pageshow','race:registration','race:station-complete']) window.addEventListener(event, sync);
window.addEventListener('storage', event => { if ((event.key === null || event.key === prefix+doneKey) && restored()) showPass(false); });
sync(); setInterval(repaintRace, 1000);
by('start-task').addEventListener('click', () => by(restored() || doneHere ? 'pass-title' : 'planner-title').focus());
by('print-paper').addEventListener('click', () => window.print());

const staff = by('staff'), staffButton = by('staff-trigger'), pin = by('staff-pin');
let staffNonce = 0, verified = false, holdTimer = 0, touchOrigin;
const cancelHold = () => clearTimeout(holdTimer);
function openStaff() {
  cancelHold();
  if (staff.open) return;
  verified=false; staffNonce++;
  by('staff-form').hidden = false; by('staff-menu').hidden = true;
  pin.value = ''; pin.removeAttribute('aria-invalid'); by('staff-error').textContent = '';
  staff.showModal(); pin.focus();
}
staffButton.addEventListener('keydown', event => { if (['Enter',' '].includes(event.key) && !event.repeat) { event.preventDefault(); openStaff(); } });
staffButton.addEventListener('click', event => { if (event.detail === 0) openStaff(); });
staffButton.addEventListener('pointerdown', event => { if (!event.isPrimary || event.button!==0) return; cancelHold(); touchOrigin=[event.clientX,event.clientY]; holdTimer=setTimeout(openStaff,1500); });
staffButton.addEventListener('pointermove', event => { if (touchOrigin && Math.hypot(event.clientX-touchOrigin[0],event.clientY-touchOrigin[1])>10) cancelHold(); });
for (const event of ['pointerleave','pointerup','pointercancel','contextmenu','blur']) staffButton.addEventListener(event, e => { cancelHold(); if(e.type==='contextmenu')e.preventDefault(); });
staff.addEventListener('close', () => { verified=false; staffNonce++; pin.value=''; });
by('staff-form').addEventListener('submit', async event => {
  event.preventDefault();
  const value = pin.value.trim(), nonce = ++staffNonce;
  let allowed = false;
  try { allowed = await window.RaceAssist?.verifyLocalPin(value); } catch { /* Fail closed. */ }
  if (!staff.open || nonce !== staffNonce || value !== pin.value.trim()) return;
  if (!allowed) { pin.setAttribute('aria-invalid','true'); by('staff-error').textContent='הקוד לא תאם. נסו שוב.'; pin.focus(); return; }
  verified=true; pin.value=''; by('staff-form').hidden=true; by('staff-menu').hidden=false; by('staff-menu-heading').focus();
});
by('staff-demo').addEventListener('click', () => { if(staff.open && verified) { staff.close(); by('demo').showModal(); } });
by('staff-release').addEventListener('click', () => { if(staff.open && verified) { staff.close(); finish(); } });
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => by(button.dataset.close).close());

const trivia = by('trivia');
let triviaTick;
by('next-station').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
  event.preventDefault();
  by('trivia-feedback').textContent = '';
  const deadline = Date.now()+10000;
  by('trivia-clock').textContent='10';
  trivia.showModal();
  triviaTick = setInterval(() => {
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    by('trivia-clock').textContent=String(left);
    if (!left) { clearInterval(triviaTick); location.href=map; }
  },200);
});
trivia.addEventListener('close', () => clearInterval(triviaTick));
for (const answer of trivia.querySelectorAll('[data-trivia]')) answer.addEventListener('click', () => { by('trivia-feedback').textContent=answer.dataset.trivia==='right' ? 'נכון, שינוי בתנאים מצדיק בדיקה חדשה.' : 'נסו שוב: מה השתנה בין שני החדרים?'; });
const keepReturn = dialog => {
  if (dialog.matches('dialog[open]') && !dialog.querySelector('.race-return-map')) dialog.append(document.querySelector('body > .race-return-map').cloneNode(true));
};
new MutationObserver(changes => { for (const {target} of changes) keepReturn(target); }).observe(document.body, {subtree:true,attributes:true,attributeFilter:['open']});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* Optional offline shell. */ });

// This board is independent of completion, the race clock and saved progress.
const bonus = by('bonus-round');
bonus.addEventListener('toggle', () => {
  if (!bonus.open || !by('bonus-board').hidden) return;
  const selected = new Set(), controls = new Map();
  const renderBonus = () => {
    const {cost} = checkBonus([...selected]);
    const used = by('bonus-cost');
    used.textContent = `${cost} מתוך ${bonusBudget}`;
    used.dataset.over = String(cost > bonusBudget);
    for (const [id, {button,state}] of controls) {
      button.setAttribute('aria-pressed',String(selected.has(id)));
      state.textContent = selected.has(id) ? 'נבחר' : 'לבחירה';
    }
    by('bonus-review').hidden = true;
  };
  for (const card of bonusCards) {
    const button = make('button','',by('bonus-cards'));
    button.type = 'button'; button.className = 'equipment'; button.dataset.bonusCard = card.id;
    make('strong',card.title,button);
    make('span',card.cost === 1 ? 'יחידה אחת' : `${card.cost} יחידות`,button).className = 'price';
    make('span',card.detail,button).className = 'card-detail';
    const state = make('span','',button); state.className = 'card-state'; state.setAttribute('aria-hidden','true');
    controls.set(card.id,{button,state});
    button.addEventListener('click', () => {
      if (!selected.delete(card.id)) selected.add(card.id);
      renderBonus();
    });
  }
  by('bonus-check').addEventListener('click', () => {
    const {cost,missing,ok} = checkBonus([...selected]);
    const result = by('bonus-result'), feedback = by('bonus-feedback');
    feedback.replaceChildren();
    result.textContent = ok ? 'עובד! כל שלוש הדרישות נכנסות ב־4 יחידות.' : 'עוד תיקון קטן והתכנית תעבוד:';
    if (cost > bonusBudget) make('li',`התקציב הוא ${bonusBudget} יחידות. בחרתן ${cost}.`,feedback);
    for (const need of missing) make('li',`חסר: ${need.label}.`,feedback);
    if (ok) make('li','החץ מכוון לעמדה, הכרטיסים נותנים הסבר כתוב, והחומרים נשארים ליד שפת השולחן.',feedback);
    by('bonus-review').hidden = false;
    result.focus();
  });
  by('bonus-reset').addEventListener('click', () => { selected.clear(); renderBonus(); controls.values().next().value.button.focus(); });
  renderBonus();
  by('bonus-board').hidden = false;
});
