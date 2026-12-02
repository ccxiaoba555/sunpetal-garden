// Sunpetal Garden — main.js
// Boot, the game loop, the end-of-day flow, and the self-test hook
// (?selftest=1 plays a scripted game through the real rules and reports).

import { VIEW_H, VIEW_W } from './config.js';
import { buySeed, createGame, isMature, sellBasket, setMessage } from './state.js';
import { advanceNight } from './simulate.js';
import { bindInput, applyToolToPlot } from './input.js';
import { render } from './render.js';
import { isMuted, setMuted, sfx, startMusic, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

let state = shotName ? stageShot(shotName) : createGame(20261202);
state.muted = false;

let lastEndDayAt = 0;
function endDay() {
  if (state.phase !== 'play') return;
  // A fast double click must not skip two nights (ripe crops would wilt).
  const now = performance.now();
  if (now - lastEndDayAt < 300) return;
  lastEndDayAt = now;
  advanceNight(state);
  sfx('day');
}

function restart() {
  // Restart IN PLACE: the input handlers close over this exact state
  // object, so rebinding the variable would leave every click acting
  // on the dead, ended game while the fresh one renders.
  Object.assign(state, createGame(20261202));
  state.muted = isMuted();
  state.phase = 'play';
  clearSave();
  setMessage(state, 'A fresh season! Day 1 — Spring. Plant your first seeds!', 'info');
}

// --- Save / resume -----------------------------------------------------
// A 28-day season is a long sit; keep a snapshot in localStorage so a
// refresh or a closed tab does not lose the run. Only plain data is
// stored — particles, popups and hover state always start fresh.
const SAVE_KEY = 'sunpetal-garden-save-v1';
const SAVE_FIELDS = [
  'seed', 'day', 'coins', 'earned', 'water', 'seeds', 'basket', 'plots',
  'selectedTool', 'weather', 'rainTonight', 'lastRain', 'harvested',
  'planted', 'message', 'messageTone',
];

function snapshotOf(s) {
  const snap = {};
  SAVE_FIELDS.forEach((f) => { snap[f] = s[f]; });
  return JSON.stringify(snap);
}

function clearSave() {
  try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage unavailable */ }
}

let lastSnapshot = '';
function persistSave() {
  if (state.phase === 'play') {
    const snap = snapshotOf(state);
    if (snap !== lastSnapshot) {
      lastSnapshot = snap;
      try { window.localStorage.setItem(SAVE_KEY, snap); } catch (e) { /* storage unavailable */ }
    }
  } else if (state.phase === 'end' && lastSnapshot !== '') {
    lastSnapshot = '';
    clearSave();
  }
}

function restoreSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const snap = JSON.parse(raw);
    if (!snap || !Array.isArray(snap.plots) || snap.plots.length !== 20) return false;
    SAVE_FIELDS.forEach((f) => { if (f in snap) state[f] = snap[f]; });
    state.phase = 'play';
    setMessage(state, `Welcome back — Day ${state.day}. Pick up right where you left off.`, 'info');
    return true;
  } catch (e) {
    return false;
  }
}

const api = {
  sfx,
  endDay,
  restart,
  toggleMute() {
    state.muted = setMuted(!state.muted);
  },
};

bindInput(canvas, state, api);

let lastTick = 0;
function tick(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000 || 0);
  lastTick = now;
  state.animTime = now;
  state.particles.forEach((p) => {
    p.life -= dt;
    p.x += (p.vx || 0) * dt;
    p.y += (p.vy || 0) * dt;
  });
  state.particles = state.particles.filter((p) => p.life > 0);
  state.popups.forEach((p) => {
    p.life -= dt;
    p.y -= 24 * dt;
  });
  state.popups = state.popups.filter((p) => p.life > 0);
  render(state);
  persistSave();
  window.requestAnimationFrame(tick);
}

function runSelftest() {
  const out = [];
  const check = (name, ok) => out.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    const s = createGame(99);
    s.phase = 'play';
    check('starts with 40 coins', s.coins === 40);
    check('starts with 20 empty beds', s.plots.length === 20 && s.plots.every((p) => p.crop === null));

    s.selectedTool = 'seed-sunpetal';
    [0, 1, 2, 3].forEach((i) => applyToolToPlot(s, i, () => {}));
    check('planted 4 sunpetals', s.plots.slice(0, 4).every((p) => p.crop === 'sunpetal'));
    check('seeds spent', s.seeds.sunpetal === 0);

    s.selectedTool = 'can';
    [0, 1, 2, 3].forEach((i) => applyToolToPlot(s, i, () => {}));
    check('watered 4 beds', s.plots.slice(0, 4).every((p) => p.moisture >= 75));
    check('can drained by 4', s.water === 8);

    advanceNight(s);
    s.selectedTool = 'can';
    [0, 1, 2, 3].forEach((i) => applyToolToPlot(s, i, () => {}));
    advanceNight(s);
    check('day advanced to 3', s.day === 3);
    check('sunpetals ripe after 2 watered nights', s.plots.slice(0, 4).every((p) => isMature(p)));

    s.selectedTool = 'basket';
    [0, 1, 2, 3].forEach((i) => applyToolToPlot(s, i, () => {}));
    check('harvested into basket', s.basket.sunpetal === 8); // spring featured: 2 each
    const before = s.coins;
    const sold = sellBasket(s);
    check('sold harvest for coins', sold > 0 && s.coins === before + sold);

    // Weeds and the shovel.
    s.plots[5].weed = true;
    s.selectedTool = 'shovel';
    applyToolToPlot(s, 5, () => {});
    check('shovel clears weeds', s.plots[5].weed === false);

    // Buying seeds.
    const coinsBeforeBuy = s.coins;
    const boughtSeed = buySeed(s, 'cloudmelon');
    check('buying a cloudmelon seed works', boughtSeed && s.seeds.cloudmelon === 1 && s.coins === coinsBeforeBuy - 14);

    // Play to the end of the season.
    while (s.phase === 'play') advanceNight(s);
    check('season ends at day 29', s.day === 29 && s.phase === 'end');

    // Shot scenes stage without throwing.
    ['start', 'play', 'rush', 'end'].forEach((name) => {
      const staged = stageShot(name);
      render(staged);
    });
    check('all 4 shot scenes render', true);
  } catch (err) {
    out.push(`FAIL exception: ${err.message}`);
  }
  const failed = out.some((line) => line.startsWith('FAIL'));
  const el = document.getElementById('selftest');
  el.textContent = `SELFTEST ${failed ? 'FAIL' : 'PASS'} :: ${out.join(' | ')}`;
  document.title = `SELFTEST ${failed ? 'FAIL' : 'PASS'}`;
  // Also leave the verdict in the DOM for headless checks.
  const verdict = document.createElement('div');
  verdict.id = 'selftest-verdict';
  verdict.textContent = failed ? 'FAIL' : 'PASS';
  document.body.appendChild(verdict);
}

if (selftest) {
  render(state);
  runSelftest();
} else if (shotName) {
  // Staged screenshot: one deterministic frame, no loop.
  render(state);
} else {
  restoreSave();
  window.addEventListener('pointerdown', () => { unlockAudio(); startMusic(); }, { once: true });
  window.requestAnimationFrame(tick);
}
