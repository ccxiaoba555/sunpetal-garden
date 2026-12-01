// Sunpetal Garden — input.js
// Mouse and keyboard: pick a tool (keys 1–7 or the seed rack), click a bed to
// use it, Space ends the day. Hovering a bed shows what is growing there.

import { hitTest, plotRect } from './render.js';
import { buySeed, clearPlot, harvestPlot, isMature, plantPlot, sellBasket, setMessage, waterPlot } from './state.js';
import { advanceNight } from './simulate.js';

function spawnDrops(state, rect) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: rect.x + 20 + Math.random() * (rect.w - 40),
      y: rect.y + 20 + Math.random() * 30,
      vx: 0, vy: 30 + Math.random() * 40,
      size: 2 + Math.random() * 2, color: '#4aa3d8',
      life: 0.5, maxLife: 0.5,
    });
  }
}

function spawnSparkles(state, rect) {
  for (let i = 0; i < 12; i += 1) {
    state.particles.push({
      x: rect.x + rect.w / 2 + (Math.random() - 0.5) * 60,
      y: rect.y + rect.h / 2 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 30,
      size: 2 + Math.random() * 3, color: '#f7c948',
      life: 0.7, maxLife: 0.7,
    });
  }
}

function addPopup(state, x, y, text, color = '#3d6b2f') {
  state.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function applyToolToPlot(state, index, sfx) {
  const tool = state.selectedTool;
  const rect = plotRect(index % 5, Math.floor(index / 5));
  if (tool.startsWith('seed-')) {
    if (plantPlot(state, index)) {
      sfx('plant');
      addPopup(state, rect.x + rect.w / 2, rect.y + 20, 'Planted!', '#4d8a3f');
    } else sfx('error');
    return;
  }
  if (tool === 'can') {
    if (waterPlot(state, index)) {
      sfx('water');
      spawnDrops(state, rect);
    } else sfx('error');
    return;
  }
  if (tool === 'basket') {
    if (harvestPlot(state, index)) {
      sfx('harvest');
      spawnSparkles(state, rect);
      addPopup(state, rect.x + rect.w / 2, rect.y + 20, 'Harvested!', '#b07818');
    } else {
      const plot = state.plots[index];
      setMessage(state, plot.crop === null ? 'Nothing to harvest here yet.' : 'Not ripe yet — keep watering!', 'warn');
      sfx('error');
    }
    return;
  }
  if (tool === 'shovel') {
    if (clearPlot(state, index)) sfx('click');
    else sfx('error');
  }
}

export function bindInput(canvas, state, api) {
  const { sfx } = api;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    state.mouse = { x: p.x, y: p.y, inside: true };
    const hit = hitTest(state, p.x, p.y);
    state.hoverPlot = hit.type === 'plot' ? hit.index : -1;
  });
  canvas.addEventListener('pointerleave', () => {
    state.mouse.inside = false;
    state.hoverPlot = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    state.mouse = { x: p.x, y: p.y, inside: true };
    const hit = hitTest(state, p.x, p.y);
    if (hit.type === 'start') {
      state.phase = 'play';
      setMessage(state, 'Day 1 — Spring. Plant your first seeds!', 'info');
      sfx('day');
      return;
    }
    if (hit.type === 'again') {
      api.restart();
      return;
    }
    if (state.phase !== 'play') return;
    if (hit.type === 'sound') { api.toggleMute(); return; }
    if (hit.type === 'endDay') { api.endDay(); return; }
    if (hit.type === 'sell') {
      if (sellBasket(state) > 0) sfx('coin');
      else sfx('error');
      return;
    }
    if (hit.type === 'buy') {
      if (buySeed(state, hit.crop)) sfx('coin');
      else sfx('error');
      return;
    }
    if (hit.type === 'tool') {
      state.selectedTool = hit.tool;
      sfx('click');
      return;
    }
    if (hit.type === 'plot') applyToolToPlot(state, hit.index, sfx);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (state.phase === 'title' && (key === 'enter' || key === ' ')) {
      state.phase = 'play';
      setMessage(state, 'Day 1 — Spring. Plant your first seeds!', 'info');
      sfx('day');
      return;
    }
    if (state.phase === 'end' && key === 'r') { api.restart(); return; }
    if (state.phase !== 'play') return;
    const toolKeys = { 1: 'seed-sunpetal', 2: 'seed-moonberry', 3: 'seed-emberpepper', 4: 'seed-cloudmelon', 5: 'can', 6: 'basket', 7: 'shovel' };
    if (toolKeys[key]) {
      state.selectedTool = toolKeys[key];
      sfx('click');
      return;
    }
    if (key === ' ') { event.preventDefault(); api.endDay(); return; }
    if (key === 'm') { api.toggleMute(); return; }
    if (key === 'enter') { api.endDay(); }
  });
}

export { advanceNight };
