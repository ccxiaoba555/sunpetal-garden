// Sunpetal Garden — random.js
// A tiny seeded RNG (mulberry32) so staged screenshots and the self-test are
// reproducible, plus the small helpers the game uses to roll weather and prices.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    chance(p) {
      return next() < p;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}

/** A daily price multiplier per crop, deterministic for a given day. */
export function dailyPriceMultiplier(cropId, day) {
  let h = 2166136261;
  const s = `${cropId}:${day}`;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const r = mulberry32(h >>> 0);
  return 0.8 + r() * 0.4;
}
