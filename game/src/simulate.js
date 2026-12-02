// Sunpetal Garden — simulate.js
// The night shift: what happens when the player ends the day. Watered soil
// grows crops, dry soil stalls them, rain soaks every bed, weeds sprout, and
// ripe crops left too long wilt. Water and soil carry between days — that is
// the whole game.

import {
  CROP_BY_ID, TOTAL_DAYS, cropSeasonFactor, moistureFactor, seasonForDay,
} from './config.js';
import {
  CAN_CAPACITY, MOISTURE_DECAY, RAIN_MOISTURE, WEED_CHANCE,
  WILT_AFTER_NIGHTS, basketTotal, isMature, sellBasket, setMessage,
} from './state.js';
import { makeRng } from './random.js';

export function advanceNight(state) {
  const rng = makeRng(state.seed * 1000 + state.day);
  const season = seasonForDay(state.day);
  // Tonight's rain was decided at dawn, together with the forecast
  // (state.rainTonight), so the forecast the player sees actually
  // predicts the night. The discarded draw below keeps this night's
  // RNG stream aligned with the stream the self-test and the staged
  // shots were tuned against.
  rng.chance(0.25);
  const rain = state.rainTonight === true;
  state.lastRain = rain;

  let grew = 0;
  let wilted = 0;
  let weeds = 0;
  let ripened = 0;

  state.plots.forEach((plot) => {
    if (rain) plot.moisture = Math.max(plot.moisture, RAIN_MOISTURE);
    else plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);

    if (plot.crop === null) {
      if (rng.chance(WEED_CHANCE * 0.4)) { plot.weed = true; weeds += 1; }
      return;
    }
    if (plot.wilt) return;

    if (isMature(plot)) {
      plot.matureNights += 1;
      if (plot.matureNights >= WILT_AFTER_NIGHTS) {
        plot.wilt = true;
        wilted += 1;
      }
      return;
    }

    if (plot.weed) {
      return; // weeds choke growth until cleared
    }
    if (rng.chance(WEED_CHANCE)) {
      plot.weed = true;
      weeds += 1;
      return;
    }

    const crop = CROP_BY_ID[plot.crop];
    const gain = (1 / crop.days)
      * moistureFactor(plot.moisture)
      * cropSeasonFactor(crop, season.id);
    if (gain > 0) {
      plot.progress = Math.min(1, plot.progress + gain);
      grew += 1;
      if (plot.progress >= 1) ripened += 1;
    }
  });

  // A new day, a fresh forecast and a full can. The forecast also
  // settles tonight's rain right now, so the two never disagree.
  state.day += 1;
  state.water = CAN_CAPACITY;
  state.weather = rng.chance(0.3) ? 'rainy' : 'sunny';
  state.rainTonight = state.weather === 'rainy';

  const parts = [];
  if (rain) parts.push('Rain fell overnight — every bed is soaked');
  if (grew > 0) parts.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (ripened > 0) parts.push(`${ripened} crop${ripened > 1 ? 's' : ''} ripened — ready to harvest!`);
  if (weeds > 0) parts.push(`${weeds} weed${weeds > 1 ? 's' : ''} sprouted`);
  if (wilted > 0) parts.push(`${wilted} crop${wilted > 1 ? 's' : ''} wilted — harvest ripe crops in time!`);
  if (parts.length === 0) parts.push('A quiet night in the garden');

  if (state.day > TOTAL_DAYS) {
    state.phase = 'end';
    state.endReason = 'The 28-day season is over.';
    // One last trip to the market: whatever is still in the basket is
    // sold at final prices instead of being thrown away.
    if (basketTotal(state) > 0) state.finalSale = sellBasket(state);
    setMessage(state, 'Season over! See how your garden did.', 'info');
    return parts;
  }

  const next = seasonForDay(state.day);
  setMessage(state, `${parts.join('. ')}. Day ${state.day} — ${next.name}. ${next.blurb}`, 'info');
  return parts;
}
