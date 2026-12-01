// Sunpetal Garden — shots.js
// The staged scenes behind ?shot=start|play|rush|end. Each scene arranges a
// real garden state by hand (real crops, a real basket, a real calendar) and
// lets the normal renderer paint it, so a screenshot is exactly what the game
// looks like mid-season. Deterministic: fixed plots, fixed coins, no clock.

import { CROP_BY_ID } from './config.js';
import { createGame, setMessage } from './state.js';

function setPlot(state, index, cropId, progress, moisture, weed = false) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.weed = weed;
  plot.wilt = false;
  plot.matureNights = 0;
}

function gardenAtSeveralStages(state) {
  // Row 1: sunpetals, sprout to ripe.
  setPlot(state, 0, 'sunpetal', 0.15, 70);
  setPlot(state, 1, 'sunpetal', 0.45, 55);
  setPlot(state, 2, 'sunpetal', 0.8, 40);
  setPlot(state, 3, 'sunpetal', 1, 65);
  setPlot(state, 4, 'sunpetal', 1, 30);
  // Row 2: moonberries mid-growth, one weedy.
  setPlot(state, 5, 'moonberry', 0.3, 80);
  setPlot(state, 6, 'moonberry', 0.6, 45);
  setPlot(state, 7, 'moonberry', 1, 60);
  setPlot(state, 8, 'moonberry', 0.5, 25, true);
  setPlot(state, 9, 'moonberry', 0.9, 50);
  // Row 3: ember peppers, one thirsty.
  setPlot(state, 10, 'emberpepper', 0.2, 75);
  setPlot(state, 11, 'emberpepper', 0.55, 20);
  setPlot(state, 12, 'emberpepper', 0.85, 55);
  setPlot(state, 13, 'emberpepper', 1, 70);
  setPlot(state, 14, 'emberpepper', 0.4, 60);
  // Row 4: cloudmelons, big and slow.
  setPlot(state, 15, 'cloudmelon', 0.25, 65);
  setPlot(state, 16, 'cloudmelon', 0.5, 45);
  setPlot(state, 17, 'cloudmelon', 0.75, 35);
  setPlot(state, 18, 'cloudmelon', 1, 60);
  setPlot(state, 19, 'cloudmelon', 0.65, 50);
}

/**
 * Set `state` to the named scene and return it; the caller paints it once.
 * 'play' is the cover scene: beds at every stage, the watering can in hand,
 * seed and harvest inventories, and the season calendar on screen.
 */
export function stageShot(name) {
  const state = createGame(7);
  state.animTime = 1200;
  if (name === 'start') {
    state.phase = 'title';
    state.day = 1;
    setPlot(state, 0, 'sunpetal', 0.4, 70);
    setPlot(state, 1, 'sunpetal', 0.7, 60);
    setPlot(state, 5, 'moonberry', 0.3, 75);
    setPlot(state, 6, 'moonberry', 0.6, 55);
    setPlot(state, 10, 'sunpetal', 1, 65);
    setPlot(state, 11, 'moonberry', 0.85, 50);
    state.mouse = { x: 640, y: 400, inside: false };
    return state;
  }
  if (name === 'rush') {
    state.phase = 'play';
    state.day = 24;
    state.coins = 402;
    state.earned = 512;
    state.water = 4;
    state.planted = 46;
    state.harvested = 31;
    state.seeds = { sunpetal: 1, moonberry: 3, emberpepper: 0, cloudmelon: 2 };
    state.basket = { sunpetal: 3, moonberry: 4, emberpepper: 2, cloudmelon: 2 };
    gardenAtSeveralStages(state);
    state.selectedTool = 'basket';
    state.mouse = { x: 700, y: 330, inside: true };
    state.hoverPlot = 13;
    setMessage(state, 'Winter Day 24 — Moonberries are the winter pick! Harvest before they wilt.', 'good');
    return state;
  }
  if (name === 'end') {
    state.phase = 'end';
    state.day = 28;
    state.coins = 214;
    state.earned = 684;
    state.planted = 52;
    state.harvested = 37;
    state.seeds = { sunpetal: 2, moonberry: 1, emberpepper: 0, cloudmelon: 0 };
    state.basket = { sunpetal: 0, moonberry: 0, emberpepper: 0, cloudmelon: 0 };
    gardenAtSeveralStages(state);
    state.mouse = { x: 640, y: 400, inside: false };
    setMessage(state, 'Season over! See how your garden did.', 'info');
    return state;
  }
  // 'play' (default): the cover.
  state.phase = 'play';
  state.day = 12;
  state.coins = 148;
  state.earned = 312;
  state.water = 7;
  state.planted = 23;
  state.harvested = 9;
  state.seeds = { sunpetal: 3, moonberry: 2, emberpepper: 2, cloudmelon: 1 };
  state.basket = { sunpetal: 2, moonberry: 1, emberpepper: 0, cloudmelon: 0 };
  gardenAtSeveralStages(state);
  state.selectedTool = 'can';
  state.mouse = { x: 560, y: 300, inside: true };
  state.hoverPlot = -1;
  setMessage(state, 'Summer Day 12 — Ember Peppers love the heat! Water the thirsty beds.', 'good');
  return state;
}

export { CROP_BY_ID };
