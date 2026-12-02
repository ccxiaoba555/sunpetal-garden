// Sunpetal Garden — render.js
// Every pixel of the game: the beds, the plants at each stage of growth, the
// gardener with the tool in hand, the seed rack, the harvest basket, the
// season calendar and the title / season-end overlays. All art is drawn in
// code — no image files, so the game runs offline from its own folder.

import {
  COIN_GOAL, CROPS, CROP_BY_ID, LAYOUT, PALETTE, SEASONS, TOOLS, VIEW_H, VIEW_W,
  seasonDay, seasonForDay,
} from './config.js';
import {
  basketTotal, basketValue, isFeatured, isMature, sellPrice, seasonOf,
} from './state.js';
import { ratingForCoins } from './config.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function plotRect(col, row) {
  const p = LAYOUT.plot;
  const gx = LAYOUT.garden.x + (LAYOUT.garden.w - (p.cols * p.w + (p.cols - 1) * p.gapX)) / 2;
  const gy = LAYOUT.garden.y + (LAYOUT.garden.h - (p.rows * p.h + (p.rows - 1) * p.gapY)) / 2;
  return {
    x: gx + col * (p.w + p.gapX),
    y: gy + row * (p.h + p.gapY),
    w: p.w,
    h: p.h,
  };
}

/** Every clickable rectangle, computed from the same layout the painter uses. */
export function layoutHits(state) {
  const hits = { plots: [], tools: [], buys: [], endDay: null, sell: null, sound: null, start: null, again: null };
  for (let i = 0; i < 20; i += 1) {
    hits.plots.push(plotRect(i % 5, Math.floor(i / 5)));
  }
  TOOLS.forEach((tool, i) => {
    const card = { x: 8, y: 76 + i * 94, w: 180, h: 86 };
    hits.tools.push({ ...card, tool: tool.id });
    if (tool.kind === 'seed') {
      hits.buys.push({ x: 118, y: card.y + 56, w: 62, h: 24, crop: tool.crop });
    }
  });
  hits.endDay = { x: 1092, y: 736, w: 168, h: 48 };
  hits.sell = { x: 1032, y: 258, w: 232, h: 42 };
  hits.sound = { x: 1236, y: 12, w: 32, h: 32 };
  hits.start = { x: 540, y: 590, w: 200, h: 56 };
  hits.again = { x: 540, y: 600, w: 200, h: 56 };
  return hits;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitTest(state, x, y) {
  const hits = layoutHits(state);
  if (state.phase === 'title') {
    if (inRect(x, y, hits.start)) return { type: 'start' };
    return { type: 'none' };
  }
  if (state.phase === 'end') {
    if (inRect(x, y, hits.again)) return { type: 'again' };
    return { type: 'none' };
  }
  if (inRect(x, y, hits.sound)) return { type: 'sound' };
  if (inRect(x, y, hits.endDay)) return { type: 'endDay' };
  if (inRect(x, y, hits.sell)) return { type: 'sell' };
  for (const b of hits.buys) if (inRect(x, y, b)) return { type: 'buy', crop: b.crop };
  for (const t of hits.tools) if (inRect(x, y, t)) return { type: 'tool', tool: t.tool };
  for (let i = 0; i < hits.plots.length; i += 1) {
    if (inRect(x, y, hits.plots[i])) return { type: 'plot', index: i };
  }
  return { type: 'none' };
}

function soilColor(moisture) {
  if (moisture >= 60) return PALETTE.soilWet;
  if (moisture >= 30) return PALETTE.soilMoist;
  return PALETTE.soilDry;
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at growth stage 0..3. cx is the plot centre, baseY the soil line. */
export function drawPlant(ctx, crop, stage, progress, cx, baseY, size, time) {
  const sway = Math.sin(time / 900 + cx) * 0.03;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  if (stage === 0) {
    // A fresh sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -8); ctx.stroke();
    drawLeaf(ctx, 0, -8, 9, -0.7, crop.leaf);
    drawLeaf(ctx, 0, -8, 9, 0.7, crop.leaf);
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.stroke();
    drawLeaf(ctx, 0, -8, 12, -0.8, crop.leaf);
    drawLeaf(ctx, 0, -12, 12, 0.8, crop.leaf);
    drawLeaf(ctx, 0, -19, 10, -0.4, crop.leaf);
    drawLeaf(ctx, 0, -19, 10, 0.4, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    drawLeaf(ctx, 0, -10, 14, -0.8, crop.leaf);
    drawLeaf(ctx, 0, -16, 14, 0.8, crop.leaf);
    drawLeaf(ctx, 0, -24, 12, -0.5, crop.leaf);
    drawLeaf(ctx, 0, -24, 12, 0.5, crop.leaf);
    // Buds in the crop's bloom colour.
    ctx.fillStyle = crop.bloom;
    [[-6, -32], [5, -34], [0, -28]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    drawMatureCrop(ctx, crop, time);
  }
  ctx.restore();
}

function drawMatureCrop(ctx, crop, time) {
  const pulse = 1 + Math.sin(time / 500) * 0.02;
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  drawLeaf(ctx, 0, -12, 15, -0.8, crop.leaf);
  drawLeaf(ctx, 0, -18, 15, 0.8, crop.leaf);
  drawLeaf(ctx, 0, -26, 13, -0.5, crop.leaf);
  drawLeaf(ctx, 0, -26, 13, 0.5, crop.leaf);
  if (crop.id === 'sunpetal') {
    // A golden flower head with eight petals.
    ctx.fillStyle = crop.bloom;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 9, -40 + Math.sin(a) * 9, 6, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a1d';
    ctx.beginPath(); ctx.arc(0, -40, 6, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'moonberry') {
    ctx.fillStyle = crop.fruit;
    [[-8, -36], [6, -40], [0, -32], [9, -30], [-4, -42]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9c2ff';
      ctx.beginPath(); ctx.arc(bx - 1.5, by - 1.5, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    });
  } else if (crop.id === 'emberpepper') {
    ctx.fillStyle = crop.fruit;
    [[-7, -34], [7, -36], [0, -30]].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.moveTo(bx, by - 7);
      ctx.quadraticCurveTo(bx + 5, by, bx, by + 7);
      ctx.quadraticCurveTo(bx - 5, by, bx, by - 7);
      ctx.fill();
    });
  } else {
    // Cloudmelon: one big striped melon resting on the soil.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(2, -8, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6da85e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(2, -8, 13, 11, 0, -0.9 + i * 0.9, 0.9 + i * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWeeds(ctx, x, y, w, h, index) {
  ctx.strokeStyle = '#6f7d4f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const wx = x + 12 + hash01(index * 7 + i) * (w - 24);
    const wy = y + h - 8 - hash01(index * 13 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(wx, y + h - 6);
    ctx.quadraticCurveTo(wx - 4, wy - 8, wx - 8, wy - 16);
    ctx.moveTo(wx, y + h - 6);
    ctx.quadraticCurveTo(wx + 4, wy - 8, wx + 8, wy - 16);
    ctx.stroke();
  }
}

function drawWaterDrop(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(7, 2, 0, 8);
  ctx.quadraticCurveTo(-7, 2, 0, -8);
  ctx.fill();
  ctx.restore();
}

function drawToolIcon(ctx, toolId, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (toolId === 'can') {
    // Watering can, spout left, handle right.
    ctx.fillStyle = '#4aa3d8';
    roundRect(ctx, -12, -8, 22, 16, 4); ctx.fill();
    ctx.strokeStyle = '#2f7ea8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-22, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -6); ctx.quadraticCurveTo(20, -6, 18, 4); ctx.stroke();
    ctx.fillStyle = '#7cc4e8';
    ctx.beginPath(); ctx.arc(-23, -9, 3, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'basket') {
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(13, -2); ctx.lineTo(10, 10); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a5a26';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-13, -2); ctx.quadraticCurveTo(0, -16, 13, -2); ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(-4, -4, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7b4fd0';
    ctx.beginPath(); ctx.arc(4, -4, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'shovel') {
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(8, 8); ctx.stroke();
    ctx.fillStyle = '#9aa3ab';
    ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(16, 2); ctx.lineTo(14, 12); ctx.lineTo(6, 14); ctx.closePath(); ctx.fill();
  } else if (toolId.startsWith('seed-')) {
    const crop = CROP_BY_ID[toolId.slice(5)];
    ctx.fillStyle = '#fffdf6';
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    roundRect(ctx, -11, -13, 22, 26, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = crop.bloom;
    ctx.beginPath(); ctx.arc(0, -3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 9); ctx.stroke();
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = PALETTE.topBar;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 63, VIEW_W, 1);

  // Title.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpetal Garden', 16, 30);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('a 28-day garden', 16, 52);

  // Coins and goal.
  ctx.font = '700 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`🪙 ${state.coins} coins`, 252, 26);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`goal ${COIN_GOAL}c · earned ${state.earned}c`, 252, 50);

  // Weather.
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(state.weather === 'rainy' ? '🌧 Rain' : '☀️ Sunny', 452, 26);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(state.lastRain ? 'last night: rain' : 'last night: dry', 452, 50);

  // Season calendar: 28 cells, four season blocks.
  const season = seasonOf(state);
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.fillText(`${season.name} · Day ${state.day} of 28`, 600, 16);
  const calX = 600;
  const calY = 24;
  const cellW = 21;
  const cellH = 26;
  for (let d = 1; d <= 28; d += 1) {
    const s = seasonForDay(d);
    const cx = calX + (d - 1) * cellW;
    ctx.fillStyle = d < state.day ? '#e8ddc8' : s.color;
    if (d === state.day) ctx.fillStyle = '#3d2f1e';
    roundRect(ctx, cx, calY, cellW - 2, cellH, 3);
    ctx.fill();
    if (d === state.day) {
      ctx.fillStyle = '#fff';
      ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d}`, cx + (cellW - 2) / 2, calY + cellH / 2 + 1);
      ctx.textAlign = 'left';
    }
  }
  ctx.font = '11px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('Spring', calX, 60);
  ctx.fillText('Summer', calX + 7 * cellW, 60);
  ctx.fillText('Autumn', calX + 14 * cellW, 60);
  ctx.fillText('Winter', calX + 21 * cellW, 60);

  // Sound toggle.
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, 1236, 12, 32, 32, 8);
  ctx.fill(); ctx.stroke();
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(state.muted ? '🔇' : '🔊', 1252, 29);
  ctx.textAlign = 'left';
}

function drawToolbar(ctx, state) {
  const hits = layoutHits(state);
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(LAYOUT.toolbar.x, LAYOUT.toolbar.y, LAYOUT.toolbar.w, LAYOUT.toolbar.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(195, 64, 1, 736);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Seed rack', 14, 74);

  TOOLS.forEach((tool, i) => {
    const card = hits.tools[i];
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? PALETTE.accentSoft : '#fff';
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1;

    drawToolIcon(ctx, tool.id, card.x + 26, card.y + 26, 1.15);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    if (tool.kind === 'seed') {
      const crop = CROP_BY_ID[tool.crop];
      ctx.fillText(crop.name, card.x + 50, card.y + 18);
      ctx.font = '12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(`${crop.days}d · sells ${sellPrice(state, crop.id)}c${isFeatured(state, crop.id) ? ' ★' : ''}`, card.x + 50, card.y + 38);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(`owned: ${state.seeds[crop.id]}`, card.x + 50, card.y + 56);
      // Buy button.
      const buy = hits.buys.find((b) => b.crop === tool.crop);
      ctx.fillStyle = state.coins >= crop.cost ? PALETTE.accent : '#cbbfa5';
      roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BUY ${crop.cost}c`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1);
      ctx.textAlign = 'left';
    } else {
      const label = tool.id === 'can' ? 'Watering Can' : tool.id === 'basket' ? 'Harvest Basket' : 'Shovel';
      ctx.fillText(label, card.x + 50, card.y + 18);
      ctx.font = '12px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.inkSoft;
      const sub = tool.id === 'can'
        ? `water left: ${state.water}/${12}`
        : tool.id === 'basket' ? 'click ripe crops' : 'clears weeds & wilt';
      ctx.fillText(sub, card.x + 50, card.y + 38);
      if (tool.id === 'can') {
        ctx.fillStyle = PALETTE.water;
        const bw = 118;
        roundRect(ctx, card.x + 50, card.y + 54, bw, 9, 4); ctx.fill();
        ctx.fillStyle = '#bcd9ea';
        roundRect(ctx, card.x + 50, card.y + 54, bw, 9, 4); ctx.fill();
        ctx.fillStyle = PALETTE.water;
        roundRect(ctx, card.x + 50, card.y + 54, bw * (state.water / 12), 9, 4); ctx.fill();
      }
    }
    // Hotkey chip.
    ctx.fillStyle = '#efe6d2';
    roundRect(ctx, card.x + card.w - 26, card.y + 8, 18, 18, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.key, card.x + card.w - 17, card.y + 18);
    ctx.textAlign = 'left';
  });

  // Tips box.
  ctx.fillStyle = '#f3ead2';
  roundRect(ctx, 8, 734, 180, 58, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText('1–7 pick a tool · click', 16, 752);
  ctx.fillText('a bed to use it · Space', 16, 768);
  ctx.fillText('ends the day', 16, 784);
}

function drawGarden(ctx, state) {
  // Lawn backdrop.
  ctx.fillStyle = '#cfe8b4';
  ctx.fillRect(LAYOUT.garden.x, LAYOUT.garden.y, LAYOUT.garden.w, LAYOUT.garden.h);
  ctx.fillStyle = '#bcd99b';
  for (let i = 0; i < 40; i += 1) {
    const gx = LAYOUT.garden.x + hash01(i * 3) * LAYOUT.garden.w;
    const gy = LAYOUT.garden.y + hash01(i * 5) * LAYOUT.garden.h;
    ctx.beginPath(); ctx.arc(gx, gy, 2, 0, Math.PI * 2); ctx.fill();
  }

  state.plots.forEach((plot, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const r = plotRect(col, row);
    const hovered = state.hoverPlot === i;

    // Bed.
    ctx.fillStyle = hovered ? '#8a5f3c' : PALETTE.bedEdge;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.fill();
    ctx.fillStyle = soilColor(plot.moisture);
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    // Soil texture dots.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let d = 0; d < 6; d += 1) {
      ctx.beginPath();
      ctx.arc(r.x + 12 + hash01(i * 31 + d) * (r.w - 24), r.y + 14 + hash01(i * 17 + d) * (r.h - 28), 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 26;
    if (plot.crop !== null && !plot.wilt) {
      const crop = CROP_BY_ID[plot.crop];
      const stage = plot.progress >= 1 ? 3 : Math.floor(plot.progress * 4);
      drawPlant(ctx, crop, stage, plot.progress, cx, baseY, 1.5, state.animTime);
      if (isMature(plot)) {
        // Ripe glow + READY tag.
        ctx.fillStyle = 'rgba(247,201,72,0.9)';
        ctx.font = '700 12px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        roundRect(ctx, cx - 30, r.y + 8, 60, 20, 9);
        ctx.fill();
        ctx.fillStyle = '#5a3c0d';
        ctx.fillText('READY', cx, r.y + 22);
        ctx.textAlign = 'left';
      }
    }
    if (plot.wilt) {
      ctx.strokeStyle = '#8d8578';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx - 8, baseY - 14, cx - 14, baseY - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + 8, baseY - 12, cx + 14, baseY - 6); ctx.stroke();
      ctx.fillStyle = '#8d8578';
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WILTED', cx, r.y + 22);
      ctx.textAlign = 'left';
    }
    if (plot.weed) drawWeeds(ctx, r.x + 8, r.y + 30, r.w - 16, r.h - 50, i);
    if (plot.crop !== null && !isMature(plot) && plot.moisture < 30) {
      drawWaterDrop(ctx, r.x + r.w - 16, r.y + 16, 1.1);
      ctx.fillStyle = PALETTE.warn;
      ctx.font = '700 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', r.x + r.w - 16, r.y + 34);
      ctx.textAlign = 'left';
    }
    // Growth progress bar under the bed.
    if (plot.crop !== null && !plot.wilt) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      roundRect(ctx, r.x + 14, r.y + r.h - 12, r.w - 28, 6, 3);
      ctx.fill();
      ctx.fillStyle = isMature(plot) ? '#e8a91c' : '#5da244';
      roundRect(ctx, r.x + 14, r.y + r.h - 12, (r.w - 28) * Math.min(1, plot.progress), 6, 3);
      ctx.fill();
    }
  });

  // Hover tooltip.
  if (state.hoverPlot >= 0 && state.phase === 'play') {
    const plot = state.plots[state.hoverPlot];
    const r = plotRect(state.hoverPlot % 5, Math.floor(state.hoverPlot / 5));
    const lines = plot.crop === null
      ? ['Empty bed', plot.weed ? 'Weeds — clear with shovel' : 'Plant a seed here']
      : [
        `${CROP_BY_ID[plot.crop].name} · ${isMature(plot) ? 'ripe!' : `${Math.round(plot.progress * 100)}% grown`}`,
        `Soil moisture ${Math.round(plot.moisture)}%${plot.weed ? ' · WEEDS!' : ''}${plot.wilt ? ' · WILTED' : ''}`,
      ];
    const tw = 250;
    const th = 24 + lines.length * 18;
    let tx = Math.min(r.x, VIEW_W - tw - 8);
    let ty = Math.max(70, r.y - th - 8);
    ctx.fillStyle = 'rgba(61,47,30,0.92)';
    roundRect(ctx, tx, ty, tw, th, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, tx + 10, ty + 18 + i * 18));
  }
}

function drawGardener(ctx, state) {
  const m = state.mouse;
  if (!m.inside || state.phase !== 'play') return;
  const x = Math.max(LAYOUT.garden.x + 30, Math.min(LAYOUT.garden.x + LAYOUT.garden.w - 30, m.x));
  const y = Math.max(LAYOUT.garden.y + 40, Math.min(LAYOUT.garden.y + LAYOUT.garden.h - 10, m.y));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.45, 1.45);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Body: green apron.
  ctx.fillStyle = '#5da244';
  roundRect(ctx, -9, -26, 18, 26, 7);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -32, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -38, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -39, 8, Math.PI, 0); ctx.fill();
  // Arm + tool in hand.
  const tool = state.selectedTool;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(6, -20); ctx.lineTo(16, -12); ctx.stroke();
  drawToolIcon(ctx, tool, 22, -12, 1.1);
  ctx.restore();
}

function drawSide(ctx, state) {
  const x = LAYOUT.side.x;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, LAYOUT.side.y, LAYOUT.side.w, LAYOUT.side.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(x, 64, 1, 652);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🧺 Harvest basket', x + 16, 84);

  let y = 108;
  CROPS.forEach((crop) => {
    drawToolIcon(ctx, `seed-${crop.id}`, x + 32, y + 8, 0.9);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.name, x + 52, y + 2);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`× ${state.basket[crop.id]}  ·  ${sellPrice(state, crop.id)}c each`, x + 52, y + 20);
    y += 34;
  });
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText(`Basket value: ${basketValue(state)} coins`, x + 16, y + 6);

  // Sell button.
  const sell = layoutHits(state).sell;
  ctx.fillStyle = basketTotal(state) > 0 ? PALETTE.good : '#cbbfa5';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SELL HARVEST  (+${basketValue(state)}c)`, sell.x + sell.w / 2, sell.y + sell.h / 2 + 1);
  ctx.textAlign = 'left';

  // Season goal.
  const gy = 320;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.fillText('🎯 Season goal', x + 16, gy);
  const season = seasonOf(state);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`Earn ${COIN_GOAL} coins by Day 28.`, x + 16, gy + 24);
  ctx.fillText(`Day ${state.day} · ${Math.max(0, 28 - state.day)} days left`, x + 16, gy + 44);
  ctx.fillStyle = '#e8ddc8';
  roundRect(ctx, x + 16, gy + 58, 232, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.coin;
  roundRect(ctx, x + 16, gy + 58, 232 * Math.min(1, state.earned / COIN_GOAL), 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`${state.earned} / ${COIN_GOAL} coins earned`, x + 16, gy + 86);

  // Season pick.
  const py = 440;
  ctx.fillStyle = '#f3ead2';
  roundRect(ctx, x + 16, py, 232, 96, 10);
  ctx.fill();
  const featured = CROP_BY_ID[season.featured];
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText(`★ ${season.name} pick: ${featured.name}`, x + 28, py + 20);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('Grows 30% faster, yields 2,', x + 28, py + 42);
  ctx.fillText('sells for 25% more.', x + 28, py + 60);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(season.blurb, x + 28, py + 82);

  // Ledger.
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText(`Planted: ${state.planted}  ·  Harvested: ${state.harvested}`, x + 16, 580);
  ctx.fillText('Rain waters every bed for free.', x + 16, 602);
  ctx.fillText('Ripe crops wilt after 2 nights.', x + 16, 624);
  ctx.fillText('Winter grows slow but pays more.', x + 16, 646);
}

function drawBottomBar(ctx, state) {
  const bar = LAYOUT.bottomBar;
  ctx.fillStyle = PALETTE.topBar;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(bar.x, bar.y, bar.w, 1);

  ctx.fillStyle = state.messageTone === 'warn' ? PALETTE.warn : state.messageTone === 'good' ? PALETTE.good : PALETTE.ink;
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, bar.x + 12, bar.y + 26);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillText('Click a bed to use the selected tool. Water every day — dry soil stalls growth.', bar.x + 12, bar.y + 54);

  const end = layoutHits(state).endDay;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day →', end.x + end.w / 2, end.y + end.h / 2 + 1);
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText('Space', end.x + end.w / 2, end.y + end.h - 8);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(61,47,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffdf6';
  roundRect(ctx, 340, 110, 600, 460, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 110, 600, 460, 18);
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Sunpetal Garden', 640, 180);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('A 28-day garden. Plant, water, harvest — and beat the season.', 640, 214);

  ctx.textAlign = 'left';
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.ink;
  const lines = [
    '🌱  Pick a seed, click a bed to plant it. Four crops, four payoffs.',
    '💧  Water every day — dry soil stalls growth, rain waters for free.',
    '🧺  Harvest when READY, sell at the market stand for coins.',
    '🌦  Each season has a pick: it grows faster, yields double, pays more.',
    '🥀  Ripe crops wilt after 2 nights. Weeds choke growth — shovel them.',
    `🎯  Earn ${COIN_GOAL} coins by Day 28 to become a Master Gardener.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 380, 260 + i * 34));

  const start = layoutHits(state).start;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, start.x, start.y, start.w, start.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Start planting', start.x + start.w / 2, start.y + start.h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mouse + keyboard · 1–7 tools · Space ends the day', 640, 668);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(61,47,30,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffdf6';
  roundRect(ctx, 340, 100, 600, 480, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 100, 600, 480, 18);
  ctx.stroke();
  ctx.lineWidth = 1;

  const rating = ratingForCoins(state.earned);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Season complete!', 640, 165);
  ctx.font = '26px Georgia, serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`${'★'.repeat(rating.stars)}${'☆'.repeat(3 - rating.stars)}  ${rating.title}`, 640, 210);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '18px "Trebuchet MS", sans-serif';
  const rows = [
    `Coins earned: ${state.earned}  (goal was ${COIN_GOAL})`,
    `Coins in hand: ${state.coins}`,
    `Crops planted: ${state.planted}  ·  harvested: ${state.harvested}`,
    `Days tended: 28 — spring to winter, one garden.`,
  ];
  if (state.finalSale > 0) rows.push(`Final market run: +${state.finalSale}c for the last basket.`);
  rows.forEach((row, i) => ctx.fillText(row, 640, 270 + i * 36));

  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(state.earned >= COIN_GOAL
    ? 'The garden fed the whole village. Come back next season!'
    : 'A good start — next season, plant the season pick early and water daily.', 640, 440);

  const again = layoutHits(state).again;
  ctx.fillStyle = PALETTE.accent;
  roundRect(ctx, again.x, again.y, again.w, again.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.fillText('Play again', again.x + again.w / 2, again.y + again.h / 2 + 1);
  ctx.textAlign = 'left';
}

function drawParticles(ctx, state) {
  state.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  state.popups.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function render(state) {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const season = seasonOf(state);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textBaseline = 'middle';

  drawTopBar(ctx, state);
  drawToolbar(ctx, state);
  drawGarden(ctx, state);
  drawSide(ctx, state);
  drawBottomBar(ctx, state);
  drawGardener(ctx, state);
  drawParticles(ctx, state);

  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'end') drawEnd(ctx, state);
}
