(function () {
  'use strict';
  var by = function (id) { return document.getElementById(id); };
  var prefix = 'nitzanim_v1_', muted = true, context, toastTimer, frame;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var route = by('route'), sound = by('sound-toggle'), toast = by('toast');
  function progress() {
    var done = 0;
    try {
      by('route-stops').querySelectorAll('li').forEach(function (stop, index) {
        var value = localStorage.getItem(prefix + 'station0' + (index + 1) + '_complete');
        var complete = value === '1' || value === 'true';
        stop.dataset.done = String(complete);
        if (complete) done++;
        stop.querySelector('small').textContent = complete ? (index === 2 ? 'כאן · הושלם' : 'הושלם') : index === 2 ? 'כאן עכשיו' : 'טרם הושלם';
      });
      route.dataset.state = done ? 'ready' : 'empty';
      by('route-count').textContent = done + ' מתוך 6 הושלמו';
      by('route-status').textContent = done ? 'הסימון משקף את ההתקדמות שנשמרה בדפדפן הזה.' : 'אין עדיין תחנות מסומנות במכשיר הזה.';
    } catch (error) {
      route.dataset.state = 'error';
      by('route-status').textContent = 'שמירת ההתקדמות חסומה בדפדפן הזה. אפשר להמשיך בתחנה.';
    }
  }
  function announce(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toastTimer = setTimeout(function () { toast.textContent = ''; }, 3700);
  }
  function beep(kind) {
    if (muted || !context || reduced.matches || context.state !== 'running') return;
    if (kind === 'finish') {
      [440, 554.37, 659.25, 880].forEach(function (pitch, i) {
        var chime = context.createOscillator(), envelope = context.createGain(), at = context.currentTime + i * .085;
        var end = at + (i === 3 ? .2 : .13);
        chime.type = 'sine'; chime.frequency.setValueAtTime(pitch, at);
        envelope.gain.setValueAtTime(.001, at);
        envelope.gain.exponentialRampToValueAtTime(.045, at + .021);
        envelope.gain.exponentialRampToValueAtTime(.001, end - .006);
        chime.connect(envelope); envelope.connect(context.destination); chime.start(at); chime.stop(end);
      });
      return;
    }
    var note = context.createOscillator(), gain = context.createGain(), start = context.currentTime;
    note.type = 'sine'; note.frequency.setValueAtTime(440, start);
    note.frequency.exponentialRampToValueAtTime(554, start + .13);
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(.05, start + .025);
    gain.gain.exponentialRampToValueAtTime(.001, start + .18);
    note.connect(gain); gain.connect(context.destination); note.start(start); note.stop(start + .19);
  }
  var Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) {
    sound.hidden = false;
    sound.addEventListener('click', async function () {
      if (!muted) { disableSound(); return; }
      if (reduced.matches) { announce('הצלילים כבויים במצב תנועה מופחתת.'); return; }
      try {
        if (!context) context = new Audio();
        await context.resume();
        if (reduced.matches) return;
        muted = false; sound.setAttribute('aria-pressed', 'true'); by('sound-state').textContent = 'מופעלים'; beep();
      } catch (error) { announce('הדפדפן לא הצליח להפעיל צלילים.'); }
    });
  }
  function disableSound() {
    muted = true; sound.setAttribute('aria-pressed', 'false'); by('sound-state').textContent = 'כבויים';
  }
  function stopEffects() { cancelAnimationFrame(frame); by('confetti').hidden = true; }
  if (reduced.addEventListener) reduced.addEventListener('change', function () { if (reduced.matches) { disableSound(); stopEffects(); } });
  function celebrate() {
    var canvas = by('confetti');
    if (reduced.matches || document.hidden) return;
    stopEffects();
    var pen = canvas.getContext('2d');
    if (!pen) return;
    var width = innerWidth, height = innerHeight, start = performance.now();
    canvas.width = width; canvas.height = height; canvas.hidden = false;
    var confetti = Array.from({length: 26}, function (_, i) { return {x: width / 2, y: height * .54, dx: (Math.random() - .5) * width * .58, dy: -80 - Math.random() * 170, color: ['#4634a8', '#a29bfe', '#672c6e', '#215741'][i % 4]}; });
    function tick(now) {
      var t = (now - start) / 1000;
      if (t >= .83 || document.hidden || reduced.matches) { stopEffects(); return; }
      pen.clearRect(0, 0, width, height); pen.globalAlpha = Math.max(0, 1 - t/.83);
      confetti.forEach(function (p) { pen.fillStyle = p.color; pen.fillRect(p.x + p.dx*t, p.y + p.dy*t + 215*t*t, 5, 5); });
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function reveal(element, update) {
    if (!reduced.matches && document.startViewTransition && !document.hidden) {
      document.startViewTransition(update);
    } else {
      update();
      if (!reduced.matches) { element.classList.remove('v4-enter'); void element.offsetWidth; element.classList.add('v4-enter'); }
    }
  }
  var discuss = by('discuss'), expand = by('reflect-expand');
  if (discuss.showModal) {
    expand.hidden = false;
    expand.addEventListener('click', function () { by('discuss-question').textContent = by('reflection').textContent; discuss.showModal(); });
    discuss.addEventListener('close', function () { expand.focus(); });
  }
  window.addEventListener('storage', function (event) { if (!event.key || event.key.startsWith(prefix)) progress(); });
  window.addEventListener('pageshow', progress);
  route.addEventListener('toggle', function () { if (route.open) progress(); });
  progress();
  window.StationV4 = {announce: announce, beep: beep, progress: progress, reveal: reveal, celebrate: celebrate};
})();
