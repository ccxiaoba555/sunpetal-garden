// Sunpetal Garden — config.js
// Every tuning number, crop, season and layout rectangle lives here, so the
// rest of the game reads like rules instead of magic numbers.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const SEASON_LENGTH = 7;
export const TOTAL_DAYS = 28;
export const COIN_GOAL = 600;

export const SEASONS = [
  { id: 'spring', name: 'Spring', cn: '春', color: '#8fce6e', sky: '#e8f6df', featured: 'sunpetal', blurb: 'Sunpetals love the spring sun.' },
  { id: 'summer', name: 'Summer', cn: '夏', color: '#f2b13c', sky: '#fdf3d0', featured: 'emberpepper', blurb: 'Ember Peppers love the summer heat.' },
  { id: 'autumn', name: 'Autumn', cn: '秋', color: '#e07b39', sky: '#fbeedc', featured: 'cloudmelon', blurb: 'Cloudmelons swell in autumn.' },
  { id: 'winter', name: 'Winter', cn: '冬', color: '#7fb3d5', sky: '#e6eef5', featured: 'moonberry', blurb: 'Winter is slow — but buyers pay more.' },
];

// Crops: id, display name, seed cost, days to mature, base sell price,
// which seasons it loves, and the palette its plant is drawn in.
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', cn: '向阳花', cost: 3, days: 2, sell: 8,
    best: ['spring', 'summer'], poor: ['winter'],
    leaf: '#5da244', bloom: '#f7c948', fruit: '#f7c948',
    blurb: 'Quick and cheerful. Pays back in two days.',
  },
  {
    id: 'moonberry', name: 'Moonberry', cn: '月莓', cost: 6, days: 3, sell: 16,
    best: ['summer', 'autumn'], poor: ['winter'],
    leaf: '#4d7c4f', bloom: '#b388eb', fruit: '#7b4fd0',
    blurb: 'Sweet violet berries. A steady earner.',
  },
  {
    id: 'emberpepper', name: 'Ember Pepper', cn: '焰椒', cost: 10, days: 4, sell: 28,
    best: ['summer'], poor: ['winter', 'spring'],
    leaf: '#3f7a3a', bloom: '#ff8a5c', fruit: '#e23b2e',
    blurb: 'Hot and slow. Worth the wait in summer.',
  },
  {
    id: 'cloudmelon', name: 'Cloudmelon', cn: '云瓜', cost: 14, days: 5, sell: 45,
    best: ['autumn'], poor: ['winter', 'spring'],
    leaf: '#5e8f5a', bloom: '#cfe8a8', fruit: '#8fc97a',
    blurb: 'The big one. Five days, a fat purse.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'seed-sunpetal', kind: 'seed', crop: 'sunpetal', key: '1' },
  { id: 'seed-moonberry', kind: 'seed', crop: 'moonberry', key: '2' },
  { id: 'seed-emberpepper', kind: 'seed', crop: 'emberpepper', key: '3' },
  { id: 'seed-cloudmelon', kind: 'seed', crop: 'cloudmelon', key: '4' },
  { id: 'can', kind: 'can', key: '5' },
  { id: 'basket', kind: 'basket', key: '6' },
  { id: 'shovel', kind: 'shovel', key: '7' },
];

export const TOOL_LABEL = {
  can: 'Watering Can',
  basket: 'Harvest Basket',
  shovel: 'Shovel',
};

// Layout rectangles (canvas is a fixed 1280x800 stage, scaled by CSS).
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  toolbar: { x: 0, y: 64, w: 196, h: 736 },
  garden: { x: 208, y: 76, w: 796, h: 640 },
  side: { x: 1016, y: 64, w: 264, h: 652 },
  bottomBar: { x: 208, y: 724, w: 1072, h: 76 },
  plot: { w: 150, h: 148, gapX: 8, gapY: 8, cols: 5, rows: 4 },
};

export const PALETTE = {
  page: '#f6efe3',
  topBar: '#fff8e7',
  panel: '#fffdf6',
  panelEdge: '#e3d5b8',
  ink: '#3d2f1e',
  inkSoft: '#7a6a52',
  accent: '#d97b29',
  accentSoft: '#f7e3c8',
  soilDry: '#b98a5e',
  soilMoist: '#8a5f3c',
  soilWet: '#6e4a2e',
  bedEdge: '#7c5a36',
  grass: '#a8d18d',
  coin: '#f2b13c',
  good: '#4d8a3f',
  warn: '#c75b39',
  water: '#4aa3d8',
};

export function seasonForDay(day) {
  const index = Math.min(3, Math.floor((day - 1) / SEASON_LENGTH));
  return SEASONS[index];
}

export function seasonDay(day) {
  return ((day - 1) % SEASON_LENGTH) + 1;
}

export function cropSeasonFactor(crop, seasonId) {
  if (seasonId === 'winter') return 0.5;
  if (crop.best.includes(seasonId)) return 1.3;
  if (crop.poor.includes(seasonId)) return 0.6;
  return 1.0;
}

export function moistureFactor(moisture) {
  if (moisture >= 60) return 1.0;
  if (moisture >= 30) return 0.6;
  if (moisture > 0) return 0.25;
  return 0;
}

export function ratingForCoins(coins) {
  if (coins >= 900) return { title: 'Sunpetal Legend', stars: 3 };
  if (coins >= 600) return { title: 'Master Gardener', stars: 3 };
  if (coins >= 300) return { title: 'Fine Gardener', stars: 2 };
  if (coins >= 120) return { title: 'Sprouting Gardener', stars: 1 };
  return { title: 'Seedling', stars: 0 };
}
