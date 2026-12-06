/* Whirlpick – spin the wheel. Multi-wheel engine (1–4 wheels). No dependencies. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const MAX_ENTRIES = 1000;
  const MAX_WEIGHT = 1000;
  const MAX_WHEELS = 4;
  const TAU = Math.PI * 2;

  // ---------- translations (injected per page by src/build.mjs) ----------
  const I18N = window.WP_I18N || {};
  const LANG = I18N.lang || 'en';
  const PAGE = I18N.page || 'home';
  const EN = {
    emptyWheel: 'Add some entries', addFirst: 'Add at least one entry first',
    removed: '🎉 {name} (removed from the wheel)', dupesRemoved: 'Removed {n} duplicate(s)',
    confirmClear: 'Clear all entries?', resultsCopied: 'Results copied', copyFailed: 'Could not copy',
    linkCopied: 'Share link copied!', confirmReset: 'Reset entries, results and settings?',
    namePrompt: 'Name for this wheel:', confirmReplace: 'Replace the saved wheel "{name}"?',
    saved: 'Wheel saved', chooseFirst: 'Choose a saved wheel first', opened: 'Opened "{name}"',
    confirmDelete: 'Delete the saved wheel "{name}"?', imported: 'Imported {n} entries',
    noEntriesFile: 'No entries found in that file', tooLarge: 'File is too large (max 2 MB)',
    nothingExport: 'Nothing to export', winnerLive: 'Winner: {name}', wheelN: 'Wheel {n}',
    embed: 'Embed', embedTitle: 'Embed this wheel on your website',
    embedHelp: 'Paste this code into your website, blog, Google Site or LMS. It shows the entries you have now.',
    embedSize: 'Size', embedSmall: 'Small', embedMedium: 'Medium', embedLarge: 'Large',
    embedCopy: 'Copy code', embedGuide: 'Step-by-step help for WordPress, Google Sites, Wix, Notion and LMS →', embedCopied: 'Embed code copied!', close: 'Close', madeWith: 'Spin wheel by'
  };
  function t(key, vars) {
    let s = I18N[key] || EN[key] || key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  // English home keeps the original key so existing visitors keep their wheels
  // ?embed=1 : wheel shown inside an <iframe> on another site
  const EMBED = new URLSearchParams(location.search).get('embed') === '1';
  const STORE_KEY = 'whirlpick:v1' + (LANG === 'en' ? '' : ':' + LANG) + (PAGE === 'home' ? '' : ':' + PAGE);

  const PALETTES = {
    vivid:  ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'],
    pastel: ['#fca5a5', '#fcd34d', '#86efac', '#93c5fd', '#c4b5fd', '#f9a8d4', '#5eead4', '#fdba74'],
    ocean:  ['#0c4a6e', '#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#0891b2', '#155e75', '#06b6d4'],
    sunset: ['#7c2d12', '#c2410c', '#ea580c', '#f97316', '#fb923c', '#be123c', '#e11d48', '#f43f5e'],
    forest: ['#14532d', '#166534', '#15803d', '#16a34a', '#65a30d', '#4d7c0f', '#3f6212', '#22c55e'],
    mono:   ['#111827', '#374151', '#4b5563', '#6b7280', '#1f2937', '#525252', '#404040', '#262626']
  };
  const P = I18N.presets || {};
  const PRESETS = {
    yesno: P.yesno || ['Yes', 'No'],
    ynm: P.ynm || ['Yes', 'No', 'Maybe'],
    numbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    food: P.food || ['Pizza', 'Burger', 'Sushi', 'Tacos', 'Pasta', 'Salad', 'Curry', 'Noodles'],
    names: P.names || ['Ali', 'Beatriz', 'Charles', 'Diya', 'Eric', 'Fatima', 'Gabriel', 'Hanna'],
    letters: P.letters || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    latin: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    td: P.td || ['Truth', 'Dare']
  };
  // Yes / No / Maybe always get green / red / amber on the vivid palette
  const ANSWER_COLORS = {};
  ['#16a34a', '#dc2626', '#f59e0b'].forEach((c, i) => { ANSWER_COLORS[PRESETS.ynm[i].toLowerCase()] = c; });
  if (PAGE === 'truthdare') { ANSWER_COLORS[PRESETS.td[0].toLowerCase()] = '#2563eb'; ANSWER_COLORS[PRESETS.td[1].toLowerCase()] = '#e11d48'; }
  const PAGE_DEFAULTS = { yesno: PRESETS.yesno, numbers: PRESETS.numbers, letters: PRESETS.letters, truthdare: PRESETS.td,
    lucky: P.lucky || ['Grand prize *1', '20% off *3', 'Free sticker *6', 'Try again *10'],
    color: ['Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Navy', 'Purple', 'Pink', 'Brown', 'Gray', 'Black'],
    decision: ['Do it now', 'Do it later', 'Ask a friend', 'Sleep on it', 'Skip it', 'Try a small step'],
    raffle: ['Ali *3', 'Beatriz *1', 'Charles *2', 'Diya *1', 'Eric *5', 'Fatima *1'],
    mystery: ['Extra break time', 'Pick the music', 'Skip one chore', 'Choose the game', 'Mystery snack', 'Double points'] };
  // colour wheel: a slice whose label is a colour name is painted in that colour
  const COLOR_HEX = { red: '#e53935', orange: '#fb8c00', yellow: '#fdd835', green: '#43a047', teal: '#00897b', blue: '#1e88e5', navy: '#1a237e', purple: '#8e24aa', pink: '#ec407a', brown: '#6d4c41',
    gray: '#757575', grey: '#757575', black: '#111111', white: '#ffffff', cyan: '#00acc1', lime: '#c0ca33', gold: '#d4a017', silver: '#bdbdbd', maroon: '#800000', turquoise: '#26c6da', violet: '#7e57c2',
    indigo: '#3949ab', magenta: '#d81b60', beige: '#e8dcc0', olive: '#808000', coral: '#ff7f50', lavender: '#b39ddb', mint: '#98e0c0', peach: '#ffcba4', cream: '#fff5d6' };
  const PAGE_DEFAULT = PAGE_DEFAULTS[PAGE] || (PAGE === 'home' && LANG === 'en' ? PRESETS.food : PRESETS.names);

  const DEFAULT_STATE = {
    title: I18N.wheelTitle || 'Spin the Wheel',
    wheels: [{ entries: PAGE_DEFAULT.slice() }],
    count: 1,
    active: 0,
    results: [],
    palette: 'vivid',
    duration: 5,
    sound: true,
    confetti: true,
    autoRemove: false,
    theme: null,
    saved: {}
  };

  // ---------- state ----------
  let state = loadState();
  let lastWin = [];          // [{wheel, index, label}] from the last spin, for "Remove & close"

  function normalize(s) {
    // migrate v1 single-wheel data: { entries: [...] }
    if (!Array.isArray(s.wheels) || !s.wheels.length) {
      s.wheels = [{ entries: Array.isArray(s.entries) ? s.entries : PAGE_DEFAULT.slice() }];
    }
    delete s.entries;
    s.wheels = s.wheels.slice(0, MAX_WHEELS).map((w) => ({ entries: ((w && w.entries) || []).map(String).slice(0, MAX_ENTRIES) }));
    s.count = Math.min(MAX_WHEELS, Math.max(1, (s.count | 0) || 1));
    while (s.wheels.length < s.count) s.wheels.push({ entries: [] });
    s.active = Math.min(s.count - 1, Math.max(0, s.active | 0));
    s.saved = s.saved && typeof s.saved === 'object' ? s.saved : {};
    s.results = Array.isArray(s.results) ? s.results : [];
    return s;
  }
  function loadState() {
    let s = JSON.parse(JSON.stringify(DEFAULT_STATE));
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        s = { ...s, ...saved };
        // v1 data had a single `entries` list and no `wheels`
        if (!Array.isArray(saved.wheels) && Array.isArray(saved.entries)) s.wheels = [{ entries: saved.entries }];
      }
    } catch (e) { /* storage unavailable */ }
    const shared = readShareLink();
    if (shared) {
      s.title = shared.title || s.title;
      s.wheels = shared.wheels.map((e) => ({ entries: e }));
      s.count = shared.wheels.length;
      s.active = 0;
      s.results = [];
    }
    s = normalize(s);
    // a saved wheel that was emptied (Clear, or every winner removed) would load blank: show the defaults instead
    if (!shared && s.wheels.slice(0, s.count).every((w) => !w.entries.length)) {
      s.count = 1; s.active = 0; s.wheels[0].entries = PAGE_DEFAULT.slice();
    }
    return s;
  }
  function saveState() {
    if (EMBED) return;   // embeds never overwrite the visitor's own saved wheel
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  // ---------- share links ----------
  function encodeShare(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeShare(str) {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
  }
  function readShareLink() {
    const m = location.hash.match(/^#w=(.+)$/);
    if (!m) return null;
    try {
      const d = decodeShare(m[1]);
      const lists = Array.isArray(d.w) ? d.w : (Array.isArray(d.e) ? [d.e] : null);   // d.e = v1 link
      if (lists && lists.length) {
        return {
          title: String(d.t || '').slice(0, 60),
          wheels: lists.slice(0, MAX_WHEELS).map((l) => (Array.isArray(l) ? l : []).map(String).slice(0, MAX_ENTRIES))
        };
      }
    } catch (e) { /* bad link */ }
    return null;
  }

  // ---------- entries & weights ----------
  // "Prize *3" -> { label: "Prize", w: 3 }
  function parseEntry(line) {
    const m = line.match(/^(.*?)\s*\*\s*(\d+(?:\.\d+)?)$/);
    if (m && m[1]) {
      const w = Math.min(MAX_WEIGHT, parseFloat(m[2]));
      if (w > 0) return { label: m[1], w };
    }
    return { label: line, w: 1 };
  }
  function buildSlices(lines) {
    const items = lines.map(parseEntry);
    const total = items.reduce((s, it) => s + it.w, 0);
    let acc = 0;
    return items.map((it) => {
      const start = (acc / total) * TAU;
      acc += it.w;
      return { ...it, start, end: (acc / total) * TAU, p: it.w / total };
    });
  }
  function indexAtPointer(rot, slices) {
    let a = (-Math.PI / 2 - rot) % TAU;
    if (a < 0) a += TAU;
    let lo = 0, hi = slices.length - 1;     // binary search
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (a < slices[mid].end) hi = mid; else lo = mid + 1;
    }
    return lo;
  }

  // ---------- random ----------
  function randomFloat() {
    if (window.crypto && crypto.getRandomValues) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] / 4294967296;
    }
    return Math.random();
  }
  const easeOut = (x) => 1 - Math.pow(1 - x, 4);

  function textColorFor(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#111827' : '#ffffff';
  }

  // ---------- Wheel ----------
  class Wheel {
    constructor(index) {
      this.index = index;
      this.rotation = 0;
      this.spinning = false;
      this.size = 0;
      this.el = document.createElement('div');
      this.el.className = 'wheel-wrap';
      this.el.innerHTML =
        '<div class="wheel-label"></div><div class="pointer" aria-hidden="true"></div>' +
        '<canvas role="img"></canvas><button class="spin-center" type="button"></button>';
      this.canvas = this.el.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.btn = this.el.querySelector('.spin-center');
      this.btn.textContent = I18N.spin || 'SPIN';
      this.el.querySelector('.wheel-label').textContent = t('wheelN', { n: index + 1 });
      this.canvas.setAttribute('aria-label', t('wheelN', { n: index + 1 }));
      const go = () => { setActive(this.index); spinWheels([this.index]); };
      this.canvas.addEventListener('click', go);
      this.btn.addEventListener('click', go);
    }
    get lines() { return state.wheels[this.index].entries; }
    slices() { return buildSlices(this.lines); }
    resize() {
      const w = this.canvas.getBoundingClientRect().width;
      if (!w) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.size = w;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(w * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }
    color(i, n, label) {
      if (PAGE === 'color') { const hx = COLOR_HEX[label.trim().toLowerCase()]; if (hx) return hx; }
      if (state.palette === 'vivid') {
        const c = ANSWER_COLORS[label.toLowerCase()];
        if (c) return c;
      }
      const pal = PALETTES[state.palette] || PALETTES.vivid;
      let c = pal[i % pal.length];
      if (n > 1 && i === n - 1 && c === pal[0]) c = pal[(i + 1) % pal.length];
      return c;
    }
    draw() {
      const { ctx, size } = this;
      if (!size) return;
      const slices = this.slices();
      const cx = size / 2, cy = size / 2, r = size / 2 - 8;
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();

      if (!slices.length) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = '#cbd5e1'; ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.font = `600 ${Math.max(12, size / 22)}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t('emptyWheel'), cx, cy + size / 5);
        return;
      }
      const n = slices.length;
      const fit = (text, max) => {
        if (ctx.measureText(text).width <= max) return text;
        let s = text;
        while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
        return s + '…';
      };
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.rotation);
      for (let i = 0; i < n; i++) {
        const { start: a0, end: a1, label } = slices[i];
        const seg = a1 - a0;
        const color = this.color(i, n, label);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath();
        ctx.fillStyle = color; ctx.fill();
        if (n > 1) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
        const fontSize = Math.min(size / 14, seg * r * 0.55);
        if (fontSize >= 6) {
          ctx.save();
          ctx.rotate(a0 + seg / 2);
          ctx.fillStyle = textColorFor(color);
          ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(PAGE === 'mystery' && state.hideLabels !== false ? '?' : fit(label, r * 0.68), r - 12, 0);
          ctx.restore();
        }
      }
      ctx.restore();
      if (n <= 60) {
        ctx.fillStyle = '#e5e7eb';
        for (let i = 0; i < n; i++) {
          const a = this.rotation + slices[i].start;
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3), 2.5, 0, TAU); ctx.fill();
        }
      }
    }
    // resolves with { wheel, index, label }, or null when the wheel is empty
    spin(durationMs) {
      const slices = this.slices();
      if (!slices.length || this.spinning) return Promise.resolve(null);
      this.spinning = true;
      this.btn.disabled = true;
      const start = this.rotation;
      const turns = Math.max(3, Math.round(durationMs / 1000 * 1.2));
      const target = start + turns * TAU + randomFloat() * TAU;
      const t0 = performance.now();
      let lastIdx = indexAtPointer(start, slices);
      return new Promise((resolve) => {
        const frame = (now) => {
          const x = Math.min(1, (now - t0) / durationMs);
          this.rotation = start + (target - start) * easeOut(x);
          this.draw();
          const idx = indexAtPointer(this.rotation, slices);
          if (idx !== lastIdx) { tick(); lastIdx = idx; }
          if (x < 1) { requestAnimationFrame(frame); return; }
          this.rotation %= TAU;
          this.spinning = false;
          this.btn.disabled = false;
          resolve({ wheel: this.index, index: idx, label: slices[idx].label });
        };
        requestAnimationFrame(frame);
      });
    }
  }

  // ---------- elements ----------
  const grid = $('wheelGrid');
  const entriesEl = $('entries');
  const titleEl = $('wheelTitle');
  let wheels = [];

  function buildWheels() {
    grid.innerHTML = '';
    wheels = [];
    for (let i = 0; i < state.count; i++) {
      const w = new Wheel(i);
      wheels.push(w);
      grid.appendChild(w.el);
    }
    grid.dataset.count = state.count;
    document.body.classList.toggle('multi', state.count > 1);
    $('btnSpinAll').classList.toggle('hidden', state.count < 2);
    renderCountButtons();
    renderWheelTabs();
    markActive();
    requestAnimationFrame(resizeAll);
  }
  function resizeAll() { wheels.forEach((w) => w.resize()); }

  function renderCountButtons() {
    document.querySelectorAll('#countPicker button').forEach((b) => {
      const on = +b.dataset.count === state.count;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
  }
  function renderWheelTabs() {
    const box = $('wheelTabs');
    box.innerHTML = '';
    box.classList.toggle('hidden', state.count < 2);
    for (let i = 0; i < state.count; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${t('wheelN', { n: i + 1 })} (${state.wheels[i].entries.length.toLocaleString(LANG)})`;
      b.className = i === state.active ? 'active' : '';
      b.addEventListener('click', () => setActive(i));
      box.appendChild(b);
    }
  }
  function markActive() {
    wheels.forEach((w) => w.el.classList.toggle('active', state.count > 1 && w.index === state.active));
  }
  function showActiveEntries() {
    entriesEl.value = state.wheels[state.active].entries.join('\n');
    $('entryCount').textContent = state.wheels[state.active].entries.length;
  }
  function setActive(i) {
    if (i === state.active) return;
    state.active = i;
    showActiveEntries();
    renderWheelTabs();
    markActive();
    saveState();
  }
  function setCount(n) {
    if (anySpinning()) return;
    n = Math.min(MAX_WHEELS, Math.max(1, n));
    while (state.wheels.length < n) {
      // a new second wheel starts with a useful list instead of being empty
      state.wheels.push({ entries: state.wheels.length === 1 && PAGE !== 'yesno' ? PRESETS.food.slice() : PAGE_DEFAULT.slice() });
    }
    state.count = n;
    if (state.active >= n) state.active = 0;
    showActiveEntries();
    buildWheels();
    saveState();
  }

  // ---------- entries of the active wheel ----------
  const getEntries = () => entriesEl.value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, MAX_ENTRIES);
  function setEntries(list, wheelIndex = state.active) {
    state.wheels[wheelIndex].entries = list.slice(0, MAX_ENTRIES);
    if (wheelIndex === state.active) showActiveEntries();
    if (wheels[wheelIndex]) wheels[wheelIndex].draw();
    renderWheelTabs();
    saveState();
  }
  function onEntriesTyped() {
    state.wheels[state.active].entries = getEntries();
    $('entryCount').textContent = state.wheels[state.active].entries.length;
    wheels[state.active].draw();
    renderWheelTabs();
    saveState();
  }
  function removeWinners(list) {
    // highest index first so the other indexes stay valid
    list.slice().sort((a, b) => b.index - a.index).forEach((w) => {
      const e = state.wheels[w.wheel].entries.slice();
      e.splice(w.index, 1);
      setEntries(e, w.wheel);
    });
  }

  // ---------- sound ----------
  let audioCtx = null;
  let lastTick = 0;
  function tick() {
    if (!state.sound) return;
    const now = performance.now();
    if (now - lastTick < 25) return;          // several wheels: don't stack clicks
    lastTick = now;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'square';
      o.frequency.value = 900 + Math.random() * 200;
      g.gain.setValueAtTime(0.05, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.04);
      o.connect(g).connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.05);
    } catch (e) { /* audio unavailable */ }
  }
  function fanfare() {
    if (!state.sound || !audioCtx) return;
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      const at = audioCtx.currentTime + i * 0.1;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      o.connect(g).connect(audioCtx.destination);
      o.start(at); o.stop(at + 0.4);
    });
  }

  // ---------- spinning ----------
  const anySpinning = () => wheels.some((w) => w.spinning);
  async function spinWheels(indexes) {
    if (anySpinning()) return;
    const todo = indexes.filter((i) => wheels[i] && wheels[i].lines.length);
    if (!todo.length) { toast(t('addFirst')); entriesEl.focus(); return; }
    entriesEl.readOnly = true;
    $('btnSpinAll').disabled = true;
    const base = state.duration * 1000;
    // with several wheels, stagger the stops a little so each result is easy to follow
    const res = await Promise.all(todo.map((i, k) => wheels[i].spin(base + k * 400)));
    entriesEl.readOnly = false;
    $('btnSpinAll').disabled = false;
    const winners = res.filter(Boolean);
    if (!winners.length) return;
    lastWin = winners;
    const label = winners.map((w) => w.label).join(' · ');
    state.results.unshift({ name: label, time: Date.now() });
    state.results = state.results.slice(0, 200);
    renderResults();
    saveState();
    $('liveRegion').textContent = t('winnerLive', { name: label });
    fanfare();
    if (state.confetti) burstConfetti();
    if (state.autoRemove) {
      removeWinners(winners);
      lastWin = [];
      if (winners.length === 1) toast(t('removed', { name: winners[0].label }));
    }
    showWinner(winners, state.autoRemove);
  }

  // ---------- truth or dare: a random question / challenge for the result ----------
  const lastPrompt = {};
  function pickPrompt(label) {
    if (PAGE === 'color') { const hx = COLOR_HEX[label.trim().toLowerCase()]; return hx ? hx.toUpperCase() : ''; }
    if (PAGE !== 'truthdare' || !I18N.prompts || state.showPrompt === false) return '';
    const key = label.toLowerCase();
    const list = key === PRESETS.td[0].toLowerCase() ? I18N.prompts.truths
      : key === PRESETS.td[1].toLowerCase() ? I18N.prompts.dares : null;
    if (!list || !list.length) return '';
    let i;
    do { i = Math.floor(randomFloat() * list.length); } while (list.length > 1 && i === lastPrompt[key]);
    lastPrompt[key] = i;
    return list[i];
  }

  // ---------- winner modal ----------
  function showWinner(winners, alreadyRemoved) {
    const single = winners.length === 1 && state.count === 1;
    $('winnerName').classList.toggle('hidden', !single);
    $('winnerList').classList.toggle('hidden', single);
    const promptEl = $('winnerPrompt');
    promptEl.classList.add('hidden');
    if (single) {
      $('winnerName').textContent = winners[0].label;
      const prompt = pickPrompt(winners[0].label);
      if (prompt) { promptEl.textContent = prompt; promptEl.classList.remove('hidden'); }
    } else {
      const ul = $('winnerList');
      ul.innerHTML = '';
      winners.forEach((w) => {
        const li = document.createElement('li');
        const s = document.createElement('span');
        s.textContent = t('wheelN', { n: w.wheel + 1 });
        const b = document.createElement('b');
        b.textContent = w.label;
        b.dir = 'auto';
        li.append(s, b);
        ul.appendChild(li);
      });
    }
    $('btnRemove').classList.toggle('hidden', alreadyRemoved);
    $('winnerModal').classList.remove('hidden');
    $('btnClose').focus();
  }
  const hideWinner = () => $('winnerModal').classList.add('hidden');

  // ---------- results ----------
  function renderResults() {
    const ol = $('results');
    ol.innerHTML = '';
    state.results.forEach((r) => {
      const li = document.createElement('li');
      li.dir = 'auto';
      li.textContent = r.name;
      const sm = document.createElement('small');
      sm.textContent = new Date(r.time).toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' });
      li.appendChild(sm);
      ol.appendChild(li);
    });
    $('resultCount').textContent = state.results.length;
    $('noResults').classList.toggle('hidden', state.results.length > 0);
  }

  // ---------- confetti ----------
  const cc = $('confettiCanvas');
  const cctx = cc.getContext('2d');
  let particles = [];
  let confettiRunning = false;
  function burstConfetti() {
    cc.width = innerWidth; cc.height = innerHeight;
    const colors = PALETTES.vivid;
    for (let i = 0; i < 180; i++) {
      particles.push({
        x: innerWidth / 2, y: innerHeight / 2.5,
        vx: (Math.random() - 0.5) * 16, vy: Math.random() * -14 - 4,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        color: colors[i % colors.length], life: 0
      });
    }
    if (!confettiRunning) { confettiRunning = true; requestAnimationFrame(animateConfetti); }
  }
  function animateConfetti() {
    cctx.clearRect(0, 0, cc.width, cc.height);
    particles.forEach((p) => {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.fillStyle = p.color; cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cctx.restore();
    });
    particles = particles.filter((p) => p.y < cc.height + 40 && p.life < 300);
    if (particles.length) requestAnimationFrame(animateConfetti);
    else { confettiRunning = false; cctx.clearRect(0, 0, cc.width, cc.height); }
  }

  // ---------- toast / clipboard / files ----------
  let toastTimer;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { /* ignore */ }
      ta.remove();
      return ok;
    }
  }
  function importText(text, filename) {
    let lines = text.replace(/^﻿/, '').split(/\r?\n/);
    if (/\.csv$/i.test(filename)) {
      lines = lines.map((l) => {
        const m = l.match(/^\s*"((?:[^"]|"")*)"|^([^,;\t]*)/);
        return m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2] || '';
      });
    }
    const list = lines.map((s) => s.trim()).filter(Boolean);
    if (list.length > 1 && /^(names?|entr(y|ies)|items?|titles?|options?|choices?|participants?)$/i.test(list[0])) list.shift();
    if (!list.length) { toast(t('noEntriesFile')); return; }
    setEntries(list);
    toast(t('imported', { n: Math.min(list.length, MAX_ENTRIES) }));
  }
  function download(filename, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const safeFileName = (s) => (s || 'wheel').replace(/[^\p{L}\p{N}\- ]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'wheel';

  // ---------- saved wheel sets ----------
  function renderSaved() {
    const sel = $('savedList');
    const first = sel.options[0];
    sel.innerHTML = '';
    sel.appendChild(first);
    Object.keys(state.saved).sort((a, b) => a.localeCompare(b)).forEach((n) => {
      const w = state.saved[n];
      const lists = w.wheels || [w.entries || []];
      const o = document.createElement('option');
      o.value = n;
      o.textContent = `${n} (${lists.map((l) => l.length.toLocaleString(LANG)).join(' + ')})`;
      sel.appendChild(o);
    });
  }

  // ---------- fairness test (active wheel) ----------
  function runFairness() {
    const slices = wheels[state.active].slices();
    if (!slices.length) { toast(t('addFirst')); return; }
    const N = 10000;
    const wins = new Array(slices.length).fill(0);
    for (let i = 0; i < N; i++) wins[indexAtPointer(randomFloat() * TAU, slices)]++;
    const body = $('fairBody');
    body.innerHTML = '';
    slices.forEach((s, i) => {
      const exp = s.p * 100, act = (wins[i] / N) * 100;
      const sd = Math.sqrt(s.p * (1 - s.p) / N) * 100;
      const tr = document.createElement('tr');
      [s.label, exp.toFixed(2) + '%', act.toFixed(2) + '%', wins[i].toLocaleString(LANG)].forEach((v, k) => {
        const td = document.createElement('td');
        td.textContent = v;
        if (k === 2) td.className = Math.abs(act - exp) <= 3 * sd ? 'ok' : 'warn';
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    $('fairModal').classList.remove('hidden');
  }

  // ---------- random number wheel: fill from a range ----------
  function fillNumbers() {
    const from = Math.round(+$('numFrom').value);
    const to = Math.round(+$('numTo').value);
    const step = Math.max(1, Math.round(+$('numStep').value || 1));
    const count = Math.floor((to - from) / step) + 1;
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || count > MAX_ENTRIES) {
      toast(t('numRange'));
      return;
    }
    const list = [];
    for (let n = from; n <= to; n += step) list.push(String(n));
    setEntries(list);
    state.numRange = { from, to, step };
    saveState();
  }

  // ---------- lucky wheel: live table of each prize's chance ----------
  let chanceKey = null;
  function renderChances() {
    const box = $('chanceTable');
    if (!box) return;
    const lines = state.wheels[state.active].entries;
    const key = lines.join('\n');
    if (key === chanceKey) return;
    chanceKey = key;
    const ui = I18N.ui || {};
    const slices = buildSlices(lines);
    box.textContent = '';
    if (!slices.length) return;
    const pct = new Intl.NumberFormat(LANG, { style: 'percent', maximumFractionDigits: 1 });
    const num = new Intl.NumberFormat(LANG, { maximumFractionDigits: 2 });
    const table = document.createElement('table');
    const cap = document.createElement('caption');
    cap.textContent = ui.caption || 'Chance of each prize on the next spin';
    table.appendChild(cap);
    const head = table.createTHead().insertRow();
    [ui.prize || 'Prize', ui.weight || 'Weight', ui.chance || 'Chance'].forEach((h) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = h; head.appendChild(th); });
    const body = table.createTBody();
    slices.slice(0, 50).forEach((sl) => {
      const tr = body.insertRow();
      [sl.label, num.format(sl.w), pct.format(sl.p)].forEach((v, k) => { const td = tr.insertCell(); td.textContent = v; if (k === 0) td.dir = 'auto'; });
    });
    box.appendChild(table);
    if (slices.length > 50) { const more = document.createElement('p'); more.className = 'small'; more.textContent = '+ ' + (slices.length - 50).toLocaleString(LANG); box.appendChild(more); }
  }

  // ---------- random name picker: draw several names at once, no repeats ----------
  let lastPick = [];
  function pickNames() {
    const names = getEntries().map((e) => parseEntry(e).label);
    if (!names.length) { toast(t('addFirst')); entriesEl.focus(); return; }
    const n = Math.min(names.length, Math.max(1, Math.round(+$('pickCount').value || 1)));
    $('pickCount').value = n;
    if (PAGE === 'raffle') {
      // weighted draw without replacement: each ticket (weight) is one chance, an entrant can win once
      const pool = getEntries().map(parseEntry);
      lastPick = [];
      for (let k = 0; k < n && pool.length; k++) {
        const total = pool.reduce((s, it) => s + it.w, 0);
        let r = randomFloat() * total, idx = pool.length - 1;
        for (let i = 0; i < pool.length; i++) { r -= pool[i].w; if (r < 0) { idx = i; break; } }
        lastPick.push(pool.splice(idx, 1)[0].label);
      }
    } else {
      for (let i = names.length - 1; i > 0; i--) {          // Fisher–Yates with crypto randomness
        const j = Math.floor(randomFloat() * (i + 1));
        [names[i], names[j]] = [names[j], names[i]];
      }
      lastPick = names.slice(0, n);
    }
    state.pickCount = n;
    state.results.unshift({ name: lastPick.join(' · '), time: Date.now() });
    state.results = state.results.slice(0, 200);
    renderResults();
    saveState();
    const ol = $('pickList');
    ol.textContent = '';
    lastPick.forEach((name) => { const li = document.createElement('li'); li.textContent = name; li.dir = 'auto'; ol.appendChild(li); });
    $('liveRegion').textContent = t('winnerLive', { name: lastPick.join(', ') });
    $('pickModal').classList.remove('hidden');
    $('btnPickClose').focus();
    if (state.confetti) burstConfetti();
  }

  // ---------- team picker: shuffle and deal names into teams ----------
  let lastTeams = [];
  function makeTeams() {
    const names = getEntries().map((e) => parseEntry(e).label);
    const n = Math.min(50, Math.max(2, Math.round(+$('teamCount').value || 2)));
    $('teamCount').value = n;
    if (names.length < n) { toast(t('needMore')); return; }
    for (let i = names.length - 1; i > 0; i--) {          // Fisher–Yates with crypto randomness
      const j = Math.floor(randomFloat() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    lastTeams = Array.from({ length: n }, () => []);
    names.forEach((name, i) => lastTeams[i % n].push(name));   // deal like cards → sizes differ by ≤ 1
    state.teamCount = n;
    saveState();
    const grid = $('teamsGrid');
    grid.innerHTML = '';
    lastTeams.forEach((members, i) => {
      const card = document.createElement('div');
      card.className = 'team-card';
      card.style.setProperty('--team', PALETTES.vivid[i % PALETTES.vivid.length]);
      const h = document.createElement('h3');
      h.textContent = `${t('teamN', { n: i + 1 })} (${members.length.toLocaleString(LANG)})`;
      const ol = document.createElement('ol');
      members.forEach((m) => { const li = document.createElement('li'); li.textContent = m; li.dir = 'auto'; ol.appendChild(li); });
      card.append(h, ol);
      grid.appendChild(card);
    });
    $('teamsModal').classList.remove('hidden');
    if (state.confetti) burstConfetti();
  }
  const teamsText = () => lastTeams.map((m, i) => `${t('teamN', { n: i + 1 })}: ${m.join(', ')}`).join('\n');

  function applyTheme() {
    if (state.theme) document.documentElement.setAttribute('data-theme', state.theme);
    else document.documentElement.removeAttribute('data-theme');
  }

  // ---------- embed ----------
  const SITE_NAME = 'Whirlpick';
  function escAttr(v) {
    return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function pageName() {
    const h = document.querySelector('.page-h1');
    return ((h && h.textContent) || state.title || 'Spin the Wheel').split(':')[0].trim();
  }
  function setupEmbedMode() {
    document.body.classList.add('stream', 'embed');
    const robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex, follow';
    document.head.appendChild(robots);
    const credit = document.createElement('a');
    credit.className = 'embed-credit';
    credit.href = location.origin + location.pathname;
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = `🎡 ${t('madeWith')} ${SITE_NAME}`;
    document.body.appendChild(credit);
  }
  function embedCode(size) {
    const data = { t: state.title, w: state.wheels.slice(0, state.count).map((w) => w.entries) };
    const page = location.origin + location.pathname;
    const name = escAttr(pageName());
    const h = Math.round(size * (state.count > 1 ? 0.75 : 1)) + 40;
    return `<iframe src="${page}?embed=1#w=${encodeShare(data)}" title="${name}" width="${size}" height="${h}" ` +
      `style="border:0;max-width:100%;" loading="lazy" allow="fullscreen"></iframe>\n` +
      `<p style="font-size:13px;margin:4px 0 0;"><a href="${page}">${name}</a> by ${SITE_NAME}</p>`;
  }
  function setupEmbedButton() {
    const share = $('btnShare');
    if (!share || EMBED) return;
    const btn = document.createElement('button');
    btn.className = 'icon-btn'; btn.id = 'btnEmbed'; btn.type = 'button';
    btn.title = t('embedTitle');
    btn.innerHTML = '&lt;/&gt; <span></span>';
    btn.querySelector('span').textContent = t('embed');
    share.after(btn);

    const modal = document.createElement('div');
    modal.className = 'modal hidden'; modal.id = 'embedModal';
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'embedLabel');
    modal.innerHTML = `<div class="modal-box embed-box">
      <p class="modal-label" id="embedLabel"></p>
      <p class="embed-help"></p>
      <a class="embed-guide" target="_blank" rel="noopener"></a>
      <label class="embed-size"><span></span> <select id="embedSize">
        <option value="400"></option><option value="500" selected></option><option value="700"></option></select></label>
      <textarea id="embedCode" readonly rows="6" spellcheck="false"></textarea>
      <div class="modal-actions"><button type="button" id="embedClose"></button><button type="button" class="primary" id="embedCopy"></button></div>
    </div>`;
    modal.querySelector('#embedLabel').textContent = t('embedTitle');
    modal.querySelector('.embed-help').textContent = t('embedHelp');
    const guide = modal.querySelector('.embed-guide');
    guide.href = location.origin + '/embed-spin-wheel/';
    guide.textContent = t('embedGuide');
    modal.querySelector('.embed-size span').textContent = t('embedSize');
    const opts = modal.querySelectorAll('option');
    ['embedSmall', 'embedMedium', 'embedLarge'].forEach((k, i) => { opts[i].textContent = `${t(k)} (${opts[i].value}px)`; });
    modal.querySelector('#embedClose').textContent = t('close');
    modal.querySelector('#embedCopy').textContent = t('embedCopy');
    document.body.appendChild(modal);

    const code = modal.querySelector('#embedCode');
    const size = modal.querySelector('#embedSize');
    const refresh = () => { code.value = embedCode(parseInt(size.value, 10)); };
    const close = () => { modal.classList.add('hidden'); btn.focus(); };
    btn.addEventListener('click', () => { refresh(); modal.classList.remove('hidden'); code.focus(); code.select(); });
    size.addEventListener('change', refresh);
    code.addEventListener('focus', () => code.select());
    modal.querySelector('#embedClose').addEventListener('click', close);
    modal.querySelector('#embedCopy').addEventListener('click', async () => toast((await copyText(code.value)) ? t('embedCopied') : t('copyFailed')));
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) close(); });
  }

  // ---------- wiring ----------
  function init() {
    if (new URLSearchParams(location.search).get('stream') === '1') document.body.classList.add('stream');
    if (EMBED) setupEmbedMode();
    setupEmbedButton();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);

    titleEl.value = state.title;
    showActiveEntries();
    $('palette').value = state.palette;
    $('duration').value = state.duration;
    $('durLabel').textContent = state.duration;
    $('sound').checked = state.sound;
    $('confetti').checked = state.confetti;
    $('autoRemove').checked = state.autoRemove;
    $('year').textContent = new Date().getFullYear();
    applyTheme();
    renderResults();
    renderSaved();
    buildWheels();

    if ($('btnFillNumbers')) {
      if (state.numRange) {
        $('numFrom').value = state.numRange.from;
        $('numTo').value = state.numRange.to;
        $('numStep').value = state.numRange.step;
      }
      $('btnFillNumbers').addEventListener('click', fillNumbers);
      ['numFrom', 'numTo', 'numStep'].forEach((id) =>
        $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') fillNumbers(); }));
    }
    if ($('showPrompt')) {
      $('showPrompt').checked = state.showPrompt !== false;
      $('showPrompt').addEventListener('change', (e) => { state.showPrompt = e.target.checked; saveState(); });
    }
    if ($('chanceTable')) { renderChances(); setInterval(renderChances, 400); }
    if ($('hideLabels')) {
      $('hideLabels').checked = state.hideLabels !== false;
      $('hideLabels').addEventListener('change', (e) => { state.hideLabels = e.target.checked; saveState(); resizeAll(); });
    }
    if ($('btnPickNames')) {
      if (state.pickCount) $('pickCount').value = state.pickCount;
      const hidePick = () => $('pickModal').classList.add('hidden');
      $('btnPickNames').addEventListener('click', pickNames);
      $('btnPickAgain').addEventListener('click', pickNames);
      $('btnPickCopy').addEventListener('click', async () => toast((await copyText(lastPick.join('\n'))) ? t('resultsCopied') : t('copyFailed')));
      $('btnPickClose').addEventListener('click', hidePick);
      $('pickModal').addEventListener('click', (e) => { if (e.target === $('pickModal')) hidePick(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hidePick(); });
    }
    if ($('btnMakeTeams')) {
      if (state.teamCount) $('teamCount').value = state.teamCount;
      $('btnMakeTeams').addEventListener('click', makeTeams);
      $('btnTeamsAgain').addEventListener('click', makeTeams);
      $('btnTeamsCopy').addEventListener('click', async () => toast((await copyText(teamsText())) ? t('resultsCopied') : t('copyFailed')));
      const hideTeams = () => $('teamsModal').classList.add('hidden');
      $('btnTeamsClose').addEventListener('click', hideTeams);
      $('teamsModal').addEventListener('click', (e) => { if (e.target.id === 'teamsModal') hideTeams(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTeams(); });
    }

    document.querySelectorAll('#countPicker button').forEach((b) =>
      b.addEventListener('click', () => setCount(+b.dataset.count)));
    $('btnSpinAll').addEventListener('click', () => spinWheels(wheels.map((w) => w.index)));

    entriesEl.addEventListener('input', onEntriesTyped);
    titleEl.addEventListener('input', () => { state.title = titleEl.value; saveState(); });

    document.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((x) => {
          x.classList.toggle('active', x === tab);
          x.setAttribute('aria-selected', x === tab);
        });
        document.querySelectorAll('.tab-body').forEach((b) => b.classList.add('hidden'));
        $('tab-' + tab.dataset.tab).classList.remove('hidden');
      });
    });

    $('btnShuffle').addEventListener('click', () => {
      const a = getEntries();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(randomFloat() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      setEntries(a);
    });
    $('btnSort').addEventListener('click', () => setEntries(getEntries().sort((a, b) => a.localeCompare(b, LANG, { numeric: true }))));
    $('btnDupes').addEventListener('click', () => {
      const before = getEntries();
      const seen = new Set();
      const after = before.filter((e) => {
        const k = parseEntry(e).label.toLocaleLowerCase(LANG);
        if (seen.has(k)) return false;
        seen.add(k); return true;
      });
      setEntries(after);
      toast(t('dupesRemoved', { n: before.length - after.length }));
    });
    $('btnImport').addEventListener('click', () => $('fileInput').click());
    $('fileInput').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { toast(t('tooLarge')); return; }
      f.text().then((txt) => importText(txt, f.name));
      e.target.value = '';
    });
    $('btnExport').addEventListener('click', () => {
      const list = getEntries();
      if (!list.length) { toast(t('nothingExport')); return; }
      download(`${safeFileName(state.title)}${state.count > 1 ? '-' + (state.active + 1) : ''}.txt`, list.join('\n'));
    });
    $('btnClear').addEventListener('click', () => { if (confirm(t('confirmClear'))) setEntries([]); });
    document.querySelectorAll('[data-preset]').forEach((b) =>
      b.addEventListener('click', () => setEntries(PRESETS[b.dataset.preset].slice())));

    $('btnSaveWheel').addEventListener('click', () => {
      const name = (prompt(t('namePrompt'), state.title || I18N.wheelTitle || 'My wheel') || '').trim().slice(0, 60);
      if (!name) return;
      if (state.saved[name] && !confirm(t('confirmReplace', { name }))) return;
      state.saved[name] = { title: state.title, wheels: state.wheels.slice(0, state.count).map((w) => w.entries.slice()) };
      saveState(); renderSaved();
      $('savedList').value = name;
      toast(t('saved'));
    });
    $('btnLoadWheel').addEventListener('click', () => {
      const name = $('savedList').value;
      const w = state.saved[name];
      if (!w) { toast(t('chooseFirst')); return; }
      const lists = (w.wheels || [w.entries || []]).slice(0, MAX_WHEELS);
      state.title = titleEl.value = w.title || state.title;
      lists.forEach((l, i) => { state.wheels[i] = { entries: l.slice() }; });
      state.active = 0;
      state.count = 0;            // force a rebuild
      setCount(lists.length);
      toast(t('opened', { name }));
    });
    $('btnDeleteWheel').addEventListener('click', () => {
      const name = $('savedList').value;
      if (!name || !confirm(t('confirmDelete', { name }))) return;
      delete state.saved[name];
      saveState(); renderSaved();
    });

    $('btnCopyResults').addEventListener('click', async () => {
      const ok = await copyText(state.results.map((r) => r.name).join('\n'));
      toast(ok ? t('resultsCopied') : t('copyFailed'));
    });
    const hideFair = () => $('fairModal').classList.add('hidden');
    $('btnFairness').addEventListener('click', runFairness);
    $('btnFairAgain').addEventListener('click', runFairness);
    $('btnFairClose').addEventListener('click', hideFair);
    $('fairModal').addEventListener('click', (e) => { if (e.target.id === 'fairModal') hideFair(); });
    $('btnClearResults').addEventListener('click', () => { state.results = []; renderResults(); saveState(); });

    $('palette').addEventListener('change', (e) => { state.palette = e.target.value; wheels.forEach((w) => w.draw()); saveState(); });
    $('duration').addEventListener('input', (e) => { state.duration = +e.target.value; $('durLabel').textContent = state.duration; saveState(); });
    $('sound').addEventListener('change', (e) => { state.sound = e.target.checked; saveState(); });
    $('confetti').addEventListener('change', (e) => { state.confetti = e.target.checked; saveState(); });
    $('autoRemove').addEventListener('change', (e) => { state.autoRemove = e.target.checked; saveState(); });
    $('btnReset').addEventListener('click', () => {
      if (!confirm(t('confirmReset'))) return;
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      location.reload();
    });

    $('btnClose').addEventListener('click', hideWinner);
    $('btnRemove').addEventListener('click', () => { removeWinners(lastWin); lastWin = []; hideWinner(); });
    $('winnerModal').addEventListener('click', (e) => { if (e.target.id === 'winnerModal') hideWinner(); });

    $('langSelect').addEventListener('change', (e) => { location.href = e.target.value; });
    $('btnShare').addEventListener('click', async () => {
      const data = { t: state.title, w: state.wheels.slice(0, state.count).map((w) => w.entries) };
      const ok = await copyText(`${location.origin}${location.pathname}#w=${encodeShare(data)}`);
      toast(ok ? t('linkCopied') : t('copyFailed'));
    });
    $('btnFullscreen').addEventListener('click', () => {
      document.body.classList.toggle('fs');
      if (document.body.classList.contains('fs') && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen();
      }
      setTimeout(resizeAll, 100);
    });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) document.body.classList.remove('fs');
      setTimeout(resizeAll, 100);
    });
    $('btnTheme').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      state.theme = current === 'dark' ? 'light' : 'dark';
      applyTheme();
      saveState();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); spinWheels(wheels.map((w) => w.index)); }
      if (e.key === 'Escape') { hideWinner(); hideFair(); }
    });
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resizeAll, 80); });
  }

  init();
})();
