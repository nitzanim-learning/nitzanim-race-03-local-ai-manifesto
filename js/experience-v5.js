(function () {
  'use strict';
  var by = function (id) { return document.getElementById(id); };
  var prefix = 'nitzanim_v1_', ui = window.StationV4;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var table = 'https://dqskpereaqhyyqgpgmkz.supabase.co/rest/v1/race_progress';
  var headers = {apikey: 'sb_publishable_a5njpQB-JT1mu4XW_8jHSw_cD2bUQ7f'};
  var demo = by('demo'), counter = by('global-finish');
  function read(key) { try { return localStorage.getItem(prefix + key) || ''; } catch (error) { return ''; } }
  function updateTimer() {
    var raw = read('team_name') && read('team_name') === read('hub_registered_team') ? read('start_time') : '', start = /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw);
    if (start > 0 && start < 1e12) start *= 1000;
    var valid = Number.isFinite(start) && start > 0 && start <= Date.now();
    var allSaved = window.RaceFreeEntry?.showLocalFinish(valid);
    by('race-timer').hidden = !valid || allSaved;
    if (!valid || allSaved) { by('race-elapsed').textContent = ''; return; }
    var total = Math.max(0, Math.floor((Date.now() - start) / 1000));
    var two = function (n) { return String(n).padStart(2, '0'); };
    by('race-elapsed').textContent = two(Math.floor(total / 3600)) + ':' + two(Math.floor(total / 60) % 60) + ':' + two(total % 60);
  }
  var nickname = read('team_name').trim().slice(0, 100);
  if (nickname) by('team-welcome').textContent = 'היי, ' + nickname + '! אני ניצי. ברוכות הבאות למכבש.';
  updateTimer(); setInterval(updateTimer, 1000);
  ['race:station-complete', 'pageshow', 'storage'].forEach(function (event) { window.addEventListener(event, updateTimer); });
  window.addEventListener('race:registration', function () {
    var newName = read('team_name').trim().slice(0, 100);
    if (newName) by('team-welcome').textContent = 'היי, ' + newName + '! אני ניצי. ברוכות הבאות למכבש.';
    updateTimer();
  });

  var splash = by('station-splash'), splashTimer;
  function hideSplash() { clearTimeout(splashTimer); splash.hidden = true; }
  try {
    if (!sessionStorage.getItem('nitzanim_v1_station03_splash')) {
      sessionStorage.setItem('nitzanim_v1_station03_splash', '1');
      if (!reduced.matches) { splash.hidden = false; splashTimer = setTimeout(hideSplash, 1050); }
    }
  } catch (error) { /* Quiet when session storage is blocked. */ }
  splash.addEventListener('click', hideSplash);
  document.addEventListener('keydown', function (event) { if (!splash.hidden && event.key === 'Escape') hideSplash(); });

  // Only event nicknames and station numbers enter the optional progress service.
  // Neither edition text nor the free-text field is ever read here.
  var refreshTimer = 0, fetching = false, refreshAgain = false;
  async function updateCount() {
    if (!navigator.onLine) { counter.hidden = true; return; }
    if (fetching) { refreshAgain = true; return; }
    if (document.hidden || !demo.hidden) return;
    fetching = true;
    try {
      var teams = new Map(), id = 0, rows;
      do {
        var response = await fetch(table + '?select=id,team_name,station&order=id.asc&limit=500&id=gt.' + id, {headers: headers, cache:'no-store'});
        if (!response.ok) { counter.hidden = true; return; }
        rows = await response.json();
        if (!Array.isArray(rows)) { counter.hidden = true; return; }
        for (var row of rows) {
          if (Number.isInteger(row.station) && row.station >= 1 && row.station <= 6 && typeof row.team_name === 'string') {
            if (!teams.has(row.team_name)) teams.set(row.team_name, new Set());
            teams.get(row.team_name).add(row.station);
          }
        }
        var next = Number(rows[rows.length - 1]?.id);
        if (rows.length && (!Number.isSafeInteger(next) || next <= id)) { counter.hidden = true; return; }
        id = next;
      } while (rows.length === 500);
      var complete = 0;
      teams.forEach(function (stations) { if (stations.size === 6) complete++; });
      counter.textContent = complete === 1 ? 'קבוצה אחת כבר סיימה את המרוץ' : complete + ' קבוצות כבר סיימו את המרוץ';
      counter.hidden = !navigator.onLine;
    } catch (error) { counter.hidden = true; }
    finally { fetching = false; if (refreshAgain) { refreshAgain = false; updateCount(); } }
  }
  function refreshProgress() { clearTimeout(refreshTimer); refreshTimer = setTimeout(updateCount, 300); }
  window.addEventListener('online', refreshProgress);
  window.addEventListener('offline', function () { counter.hidden = true; });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshProgress(); });
  setInterval(refreshProgress, 60_000); refreshProgress();
  function complete() {
    var stop = by('route-stops').children[2]; stop.classList.add('stamp-new');
    if (!reduced.matches && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(28); } catch (error) { /* Optional feedback. */ }
    }
    if (!demo.hidden) return;
    window.dispatchEvent(new Event('race:station-complete'));
    if (!navigator.onLine) return;
    var team = window.RaceFreeEntry?.progressTeam() || 'קבוצה';
    fetch(table, {method:'POST', headers:Object.assign({}, headers, {'Content-Type':'application/json', Prefer:'return=minimal'}), body:JSON.stringify({team_name:team,station:3})}).then(function (res) { if (res.ok) refreshProgress(); }).catch(function () { /* An unavailable service never blocks the route. */ });
  }

  // A short two-layer press sound, using only the local AudioContext.
  var audio, audioTimers = [];
  function silence() { audioTimers.forEach(clearTimeout); audioTimers = []; }
  var sound = by('sound-toggle');
  sound.addEventListener('click', function () {
    if (reduced.matches) return;
    if (sound.getAttribute('aria-pressed') === 'true') { silence(); return; }
    try {
      var Context = window.AudioContext || window.webkitAudioContext;
      if (Context && !audio) audio = new Context();
      if (audio) audio.resume().catch(function () {});
    } catch (error) { /* Sound never interferes with generating. */ }
  }, true);
  function clack() {
    if (!audio || audio.state !== 'running' || reduced.matches || document.hidden || sound.getAttribute('aria-pressed') !== 'true') return;
    var t = audio.currentTime, thump = audio.createOscillator(), tap = audio.createOscillator();
    function stroke(node, type, start, end, volume, seconds) {
      var gain = audio.createGain(); node.type = type;
      node.frequency.setValueAtTime(start, t); node.frequency.exponentialRampToValueAtTime(end, t + seconds);
      gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(.001, t + seconds);
      node.connect(gain); gain.connect(audio.destination); node.start(t); node.stop(t + seconds);
    }
    stroke(thump, 'triangle', 110, 45, .09, .095);
    stroke(tap, 'square', 440, 130, .022, .045);
  }
  function printPoster(text, animated) {
    var target = by('poster-text'); silence();
    if (!animated || reduced.matches) { target.textContent = text; return; }
    var lines = [];
    text.trim().split(/\s+/).forEach(function (word) {
      var last = lines.length - 1;
      if (last < 0 || (lines[last] + ' ' + word).length > 23) lines.push(word);
      else lines[last] += ' ' + word;
    });
    target.replaceChildren();
    lines.forEach(function (line, index) {
      var span = document.createElement('span'); span.className = 'press-line inking';
      span.style.animationDelay = index * 135 + 'ms'; span.textContent = (index ? ' ' : '') + line;
      target.appendChild(span); audioTimers.push(setTimeout(clack, index * 135));
    });
  }
  if (reduced.addEventListener) reduced.addEventListener('change', function () { if (reduced.matches) { silence(); hideSplash(); } });

  var range = by('compare-range');
  function syncRange() {
    var after = Number(range.value);
    by('comparison').querySelector('.compare-stage').style.setProperty('--reveal', (100 - after) + '%');
    range.setAttribute('aria-valuetext', after === 50 ? 'חצי לפני, חצי אחרי' : after === 0 ? 'לפני בלבד' : after === 100 ? 'אחרי בלבד' : after + ' אחוזים מהגרסה שאחרי');
  }
  range.addEventListener('input', syncRange);
  function compare(previous, current) {
    var show = previous && current && previous !== current;
    by('comparison').hidden = !show;
    if (!show) return;
    ['compare-before','compare-before-visual'].forEach(function (id) { by(id).textContent = previous; });
    ['compare-after','compare-after-visual'].forEach(function (id) { by(id).textContent = current; });
    range.value = '50'; syncRange();
  }

  var stages = {
    builder:['בניית פרומפט', 'דוגמה: כתבו מניפסט לנערות ניצנים, בטון מעורר השראה, על סקרנות. הציעו צעד אחד שאפשר לעשות יחד השבוע.'],
    poster:['כרזה והשוואה', 'לפני: שינוי גדול מתחיל בצעד קטן. אחרי: אנחנו לא מחכות שיתנו לנו מקום. בקשו מהקבוצה להסביר איך שינוי הטון נשמע בשתי הגרסאות.'],
    reverse:['פרומפט הפוך', 'הקריאו: ״חברות לכיתה, אנחנו דורשות לנסות פתרון שאף אחת עוד לא הציעה!״ בקשו לנחש קהל, טון וערך. התשובה: חברות לכיתה, נועז, יצירתיות.'],
    finish:['סיום ומעבר', 'בפעילות האמיתית המניפסט נשמר רק אחרי השיח ואישור הקבוצה. אחריו מופיעים קוד המעבר, אות בהטבעת הדפוס ואתגר בונוס. בתרגול שום דבר לא נרשם.']
  };
  function demoStage(key) {
    var preview = by('demo-preview'), h = document.createElement('h3'), p = document.createElement('p');
    h.textContent = stages[key][0]; p.textContent = stages[key][1]; preview.replaceChildren(h,p);
    by('demo-tabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed',String(b.dataset.demoStage === key)); });
  }
  function enterDemo() {
    demo.hidden = false; document.documentElement.dataset.demo = 'true'; demoStage('builder'); by('demo-title').focus();
  }
  by('demo-tabs').addEventListener('click', function (event) { var button = event.target.closest('button[data-demo-stage]'); if (button) demoStage(button.dataset.demoStage); });
  by('demo-exit').addEventListener('click', function () {
    demo.hidden = true; delete document.documentElement.dataset.demo; by('staff-trigger').focus(); refreshProgress();
  });

  var bonusStyles = ['כותרת לעיתון בית הספר, עד חמש מילים.', 'פזמון שאפשר לקרוא יחד בקצב.', 'משפט ראשון בנאום של 15 שניות.', 'שלט מחאה: קצר, חד, עם פועל אחד.'];
  var lastStyle = -1;
  by('bonus-roll').addEventListener('click', function () {
    lastStyle = (lastStyle + 1 + Math.floor(Math.random() * (bonusStyles.length - 1))) % bonusStyles.length;
    by('bonus-style').textContent = bonusStyles[lastStyle];
  });

  var questions = [
    ['מהו פרומפט?', ['ההוראה שנותנות למודל', 'רק הכותרת של הכרזה', 'שם לקובץ התמונה'], 'פרומפט הוא ההוראה שנותנות למודל.'],
    ['מה יכול להשתנות כשמשנות רק את הטון?', ['האופן שבו המסר נשמע', 'שם הקבוצה', 'קוד המעבר'], 'הטון משנה איך המסר נשמע, גם כשהרעיון נשאר.'],
    ['מה מבטיח שקול הקבוצה נשאר במניפסט?', ['קוראות ובודקות את התוצאה', 'מקבלות כל תשובה כמו שהיא', 'בוחרות תשובה רק כי היא ארוכה'], 'קוראות ובודקות אם התוצאה מבטאת את מה שרציתן לומר.']
  ];
  var trivia = by('trivia'), next = by('next-station'), interval, deadline, moving = false;
  function move() {
    if (moving) return; moving = true; clearInterval(interval);
    if (trivia.open) trivia.close();
    if (reduced.matches) { location.assign(next.href); return; }
    by('tunnel').hidden = false;
    setTimeout(function () { location.assign(next.href); }, 245);
  }
  by('trivia-skip').addEventListener('click', move);
  trivia.addEventListener('cancel', function (event) { event.preventDefault(); move(); });
  window.addEventListener('pageshow', function () { moving = false; by('tunnel').hidden = true; });
  next.addEventListener('click', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0 || !trivia.showModal) return;
    event.preventDefault(); if (trivia.open || moving) return;
    var q = questions[Math.floor(Math.random() * questions.length)], answers = by('trivia-answers');
    by('trivia-question').textContent = q[0]; by('trivia-feedback').textContent = ''; answers.replaceChildren();
    var order = Math.floor(Math.random() * q[1].length);
    q[1].forEach(function (_, position) {
      var index = (position + order) % q[1].length, b = document.createElement('button');
      b.type = 'button'; b.className = 'quiet'; b.textContent = q[1][index];
      b.addEventListener('click', function () {
        by('trivia-feedback').textContent = (index === 0 ? 'נכון! ' : 'כמעט. ') + q[2];
        answers.querySelectorAll('button').forEach(function (button) { button.disabled = true; });
        by('trivia-skip').textContent = 'חזרו למפת המרוץ'; by('trivia-skip').focus();
      }); answers.appendChild(b);
    });
    by('trivia-skip').textContent = 'דלגו והמשיכו';
    try { trivia.showModal(); } catch (error) { move(); return; }
    deadline = Date.now() + 10_000;
    function tick() { var left = Math.ceil((deadline - Date.now()) / 1000); by('trivia-clock').textContent = Math.max(0,left) + ' שניות'; if (left <= 0) move(); }
    tick(); interval = setInterval(tick, 150);
  });
  window.StationV5 = {complete:complete, printPoster:printPoster, silence:silence, compare:compare, enterDemo:enterDemo};
})();
