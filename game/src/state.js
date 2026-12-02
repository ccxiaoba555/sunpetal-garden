// Sunpetal Garden — state.js
// The game state: 20 plots, seed and harvest inventories, coins, the day and
// the season. All the verbs the player can do live here; the night's
// simulation lives in simulate.js.

import {
  CROPS, CROP_BY_ID, TOTAL_DAYS, cropSeasonFactor,
  seasonForDay,
} from './config.js';
import { dailyPriceMultiplier } from './random.js';

export const CAN_CAPACITY = 12;
export const WATER_PER_USE = 45;
export const RAIN_MOISTURE = 80;
export const MOISTURE_DECAY = 25;
export const WILT_AFTER_NIGHTS = 2;
export const WEED_CHANCE = 0.12;

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 35, weed: false, wilt: false, matureNights: 0 };
}

export function createGame(seed = 20261202) {
  const plots = [];
  for (let i = 0; i < 20; i += 1) plots.push(emptyPlot());
  return {
    seed,
    phase: 'title', // title | play | end
    day: 1,
    coins: 40,
    earned: 0,
    water: CAN_CAPACITY,
    seeds: { sunpetal: 4, moonberry: 2, emberpepper: 0, cloudmelon: 0 },
    basket: { sunpetal: 0, moonberry: 0, emberpepper: 0, cloudmelon: 0 },
    plots,
    selectedTool: 'can',
    weather: 'sunny', // sunny | rainy (tonight's forecast, set at dawn)
    rainTonight: false, // decided together with the forecast at dawn
    lastRain: false,
    harvested: 0,
    planted: 0,
    message: 'Welcome to Sunpetal Garden! Pick a seed, plant it, keep it watered.',
    messageTone: 'info',
    hoverPlot: -1,
    mouse: { x: -100, y: -100, inside: false },
    particles: [],
    popups: [],
    animTime: 0,
    endReason: '',
    finalSale: 0, // coins from the automatic last-basket sale at season end
  };
}

export function seasonOf(state) {
  return seasonForDay(state.day);
}

export function isMature(plot) {
  return plot.crop !== null && plot.progress >= 1 && !plot.wilt;
}

export function isFeatured(state, cropId) {
  return seasonOf(state).featured === cropId;
}

export function sellPrice(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  let price = crop.sell * dailyPriceMultiplier(cropId, state.day);
  if (isFeatured(state, cropId)) price *= 1.25;
  // Winter grows slow but pays more — the side panel and the season
  // blurb both promise it, so the price has to keep the promise.
  if (seasonOf(state).id === 'winter') price *= 1.3;
  return Math.max(1, Math.round(price));
}

export function harvestYield(state, cropId) {
  return isFeatured(state, cropId) ? 2 : 1;
}

export function setMessage(state, text, tone = 'info') {
  state.message = text;
  state.messageTone = tone;
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.coins < crop.cost) {
    setMessage(state, `Not enough coins for ${crop.name} seeds (${crop.cost}c). Sell a harvest first!`, 'warn');
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  setMessage(state, `Bought 1 ${crop.name} seed for ${crop.cost} coins.`, 'good');
  return true;
}

export function plantPlot(state, index) {
  const tool = state.selectedTool;
  if (!tool.startsWith('seed-')) return false;
  const cropId = tool.slice(5);
  const crop = CROP_BY_ID[cropId];
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.crop !== null) {
    setMessage(state, 'That bed is already planted. Harvest or clear it first.', 'warn');
    return false;
  }
  if (plot.weed) {
    setMessage(state, 'Weeds! Clear them with the shovel first.', 'warn');
    return false;
  }
  if (state.seeds[cropId] <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more from the seed rack.`, 'warn');
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.matureNights = 0;
  plot.wilt = false;
  state.planted += 1;
  setMessage(state, `Planted ${crop.name}. Water it and watch it grow — ${crop.days} days to ripen.`, 'good');
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (state.water <= 0) {
    setMessage(state, 'The can is empty! It refills every morning.', 'warn');
    return false;
  }
  if (plot.moisture >= 95) {
    setMessage(state, 'That soil is soaked already.', 'warn');
    return false;
  }
  state.water -= 1;
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_USE);
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !isMature(plot)) return false;
  const cropId = plot.crop;
  const amount = harvestYield(state, cropId);
  state.basket[cropId] += amount;
  state.harvested += amount;
  state.plots[index] = { ...emptyPlot(), moisture: plot.moisture };
  const crop = CROP_BY_ID[cropId];
  setMessage(state, `Harvested ${amount} ${crop.name}${amount > 1 ? 's' : ''}! Sell them at the market stand.`, 'good');
  return true;
}

export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.weed) {
    plot.weed = false;
    setMessage(state, 'Weeds cleared. The bed can breathe again.', 'good');
    return true;
  }
  if (plot.wilt) {
    state.plots[index] = { ...emptyPlot(), moisture: plot.moisture };
    setMessage(state, 'Cleared a wilted plant. Plant something fresh!', 'info');
    return true;
  }
  if (plot.crop !== null) {
    state.plots[index] = { ...emptyPlot(), moisture: plot.moisture };
    setMessage(state, 'Pulled the plant out. The bed is empty again.', 'info');
    return true;
  }
  setMessage(state, 'Nothing to clear here.', 'info');
  return false;
}

export function basketTotal(state) {
  return CROPS.reduce((n, c) => n + state.basket[c.id], 0);
}

export function basketValue(state) {
  return CROPS.reduce((n, c) => n + state.basket[c.id] * sellPrice(state, c.id), 0);
}

export function sellBasket(state) {
  const total = basketTotal(state);
  if (total === 0) {
    setMessage(state, 'The harvest basket is empty — nothing to sell yet.', 'warn');
    return 0;
  }
  const value = basketValue(state);
  state.coins += value;
  state.earned += value;
  CROPS.forEach((c) => { state.basket[c.id] = 0; });
  setMessage(state, `Sold the harvest for ${value} coins! Total earned: ${state.earned}c.`, 'good');
  return value;
}

export function daysLeft(state) {
  return TOTAL_DAYS - state.day;
}
