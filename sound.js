/* ============================================================
   sorting shit · sound
   Every sound on the site is defined here and nowhere else: one
   table of voices, all synthesised from oscillators, nothing
   hotlinked and nothing to download. Short (the longest is a
   fifth of a second per note), quiet (the loudest voice peaks
   around -26 dBFS, so it sits under a lecture), and silent until
   the visitor has actually touched the page.

   One switch governs all of it: the speaker in the top bar. The
   choice is remembered, and everything is silent when the system
   asks for reduced motion.
   ============================================================ */

const Sound = (function () {
  const KEY = 'datalab-sound';
  const MASTER = 0.22;

  let on = true;          // sound is on unless it was turned off
  let ctx = null;
  let master = null;
  let touched = false;    // no context, no noise, before the first interaction

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'off') on = false;
    else if (saved === 'on') on = true;
  } catch (e) {}

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* what the switch says versus what the site may actually do */
  function audible() { return on && !reduced(); }

  function context() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function markTouched() {
    touched = true;
    const c = context();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(k => {
    window.addEventListener(k, markTouched, { passive: true });
  });

  /* ---------- the raw voices ---------- */
  function note(freq, at, dur, gain, type) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  function slide(from, to, at, dur, gain, type) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  /* ---------- the table: one entry per event in the site ----------
     Every entry is the whole definition of that sound, so a new page
     picks from this list instead of inventing a noise of its own. */
  const VOICES = {
    // moving around the site
    nav: t => { note(300, t, 0.05, 0.018, 'sine'); },
    toggle: t => { note(520, t, 0.05, 0.024); note(780, t + 0.05, 0.05, 0.022); },
    theme: t => { slide(420, 820, t, 0.16, 0.022); },
    // stepping through an algorithm
    step: t => { note(560, t, 0.04, 0.02); },
    back: t => { note(380, t, 0.045, 0.02); },
    compare: t => { note(440, t, 0.04, 0.016); },
    swap: t => { note(700, t, 0.05, 0.018); },
    // answering a question: the chord climbs with the streak
    correct: (t, o) => {
      const lv = Math.max(0, Math.min(4, (o && o.level) || 0));
      const base = 523.25 * Math.pow(2, lv / 12);
      [0, 4, 7].forEach((s, i) => note(base * Math.pow(2, s / 12), t + i * 0.07, 0.15, 0.036));
      if (lv >= 2) note(base * 2, t + 0.22, 0.18, 0.024, 'sine');
      if (lv >= 3) note(base * Math.pow(2, 12 / 12), t + 0.3, 0.2, 0.02, 'sine');
    },
    wrong: t => { note(190, t, 0.13, 0.03, 'sine'); note(150, t + 0.035, 0.12, 0.02, 'sine'); },
    // the autograder's three lines
    verdict: (t, o) => {
      if (o && o.ok) [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, t + i * 0.075, 0.19, 0.032));
      else { note(300, t, 0.12, 0.028, 'sine'); note(220, t + 0.1, 0.16, 0.026, 'sine'); }
    },
    // the ring finishing on a hold
    hold: t => { note(660, t, 0.08, 0.03); note(990, t + 0.085, 0.12, 0.028); },
  };

  function play(name, opts) {
    if (!audible()) return;
    const voice = VOICES[name];
    if (!voice) return;
    if (!touched) return;
    const c = context();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    voice(c.currentTime + 0.003, opts || {});
  }

  function set(next) {
    on = !!next;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    return on;
  }

  function toggle() {
    const now = set(!on);
    if (now) { touched = true; play('toggle'); }
    return now;
  }

  return {
    isOn: () => on,
    audible,
    reduced,
    touched: () => touched,
    play,
    set,
    toggle,
  };
})();
