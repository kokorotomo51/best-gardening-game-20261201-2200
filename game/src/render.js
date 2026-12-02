// Every pixel Sunpetal Acres paints: the sidebar (calendar, seeds, harvest, can), the
// beds with crops at each stage of growth, the title and season-end screens, particles,
// and the watering can carried beside the pointer. It never changes the garden; it
// only reads it, and it exports the hit regions the main loop routes clicks through.

import {
  CAN_CAPACITY,
  CROPS,
  DAYS_PER_YEAR,
  GARDEN,
  MOISTURE_NAMES,
  SEASONS,
  SEASON_DAYS,
  SIDEBAR,
  STAGE_NAMES,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { cropById, isMature, seasonDay, seasonOf, stageOf } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

const INK = '#3a2c1c';
const PARCHMENT = '#f6ecd4';
const PANEL_EDGE = '#8a6a44';
const TERRA = '#c96f3f';
const LEAF = '#4e7d43';

const END_DAY_RECT = { x: 1080, y: 724, w: 164, h: 52 };
const REFILL_RECT = { x: 24, y: 668, w: 252, h: 32 };
const BUY_RECT = { x: 24, y: 466, w: 252, h: 36 };

export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

function packetRect(slot) {
  return { x: 24, y: 292 + slot * 42, w: 252, h: 36 };
}

// The click targets the main loop needs, in garden coordinates.
export function hitRegions() {
  return {
    plots: Array.from({ length: GARDEN.cols * GARDEN.rows }, (_, i) => plotRect(i)),
    packets: CROPS.map((_, i) => packetRect(i)),
    endDay: END_DAY_RECT,
    refill: REFILL_RECT,
    buy: BUY_RECT,
  };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PARCHMENT;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
}

function star(ctx, cx, cy, spikes, outer, inner, color) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// One plant, drawn procedurally at its stage. Every crop keeps its own silhouette at
// every stage so it reads at a glance, even shrunk onto a contact sheet.
function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const s = scale;
  if (stage === 0) {
    // A sown bed: a low mound and five fat seeds, plain to see.
    ctx.fillStyle = '#6b4a2c';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2 * s, 20 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f2a16';
    for (const dx of [-13, -6, 0, 6, 13]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - 5 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemH = [0, 22, 40, 54, 60][stage] * s;
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 3 * s, baseY - stemH * 0.6, cx, baseY - stemH);
  ctx.stroke();
  const topY = baseY - stemH;
  if (stage === 1) {
    drawLeaf(ctx, cx, baseY - 10 * s, 17 * s, -0.7, crop.stem);
    drawLeaf(ctx, cx, baseY - 10 * s, 17 * s, 0.7, crop.stem);
    drawLeaf(ctx, cx, baseY - 18 * s, 13 * s, 0, crop.stem);
    return;
  }
  drawLeaf(ctx, cx, baseY - 14 * s, 20 * s, -0.6, crop.stem);
  drawLeaf(ctx, cx, baseY - 14 * s, 20 * s, 0.6, crop.stem);
  drawLeaf(ctx, cx, baseY - 30 * s, 17 * s, -0.8, crop.stem);
  drawLeaf(ctx, cx, baseY - 30 * s, 17 * s, 0.8, crop.stem);
  if (stage === 2) return;
  if (stage === 3) {
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, topY - 4 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = crop.bloom;
      ctx.fill();
    }
    return;
  }
  // Mature: each crop fruits in its own shape.
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(angle) * 11 * s, topY - 6 * s + Math.sin(angle) * 11 * s, 7 * s, 4 * s, angle, 0, Math.PI * 2);
      ctx.fillStyle = crop.bloom;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, topY - 6 * s, 6 * s, 0, Math.PI * 2);
    ctx.fillStyle = crop.fruit;
    ctx.fill();
  } else if (crop.id === 'moonmelon') {
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.quadraticCurveTo(cx - 16 * s, topY + 6 * s, cx - 22 * s, baseY - 10 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 24 * s, baseY - 12 * s, 13 * s, 10 * s, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = crop.fruit;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(cx - 24 * s, baseY - 12 * s, 8 * s, 6 * s, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'cinder') {
    ctx.beginPath();
    ctx.moveTo(cx - 7 * s, baseY - 2 * s);
    ctx.lineTo(cx + 7 * s, baseY - 2 * s);
    ctx.lineTo(cx, baseY - 22 * s);
    ctx.closePath();
    ctx.fillStyle = crop.fruit;
    ctx.fill();
    for (const dx of [-12, 12]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - 20 * s, 2.4 * s, 0, Math.PI * 2);
      ctx.fillStyle = '#ffcf5e';
      ctx.fill();
    }
  } else {
    for (const [dx, dy] of [[-11, -4], [0, -12], [11, -4], [-5, 4], [6, 4]]) {
      star(ctx, cx + dx * s, topY + dy * s, 5, 6.5 * s, 2.8 * s, crop.fruit);
    }
  }
  // Ripe shimmer.
  ctx.beginPath();
  ctx.arc(cx + 14 * s, topY - 16 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill();
}

function drawCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7d9b6a';
  roundRect(ctx, -14 * s, -10 * s, 28 * s, 24 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = '#42582f';
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12 * s, -2 * s);
  ctx.lineTo(24 * s, -12 * s);
  ctx.lineTo(28 * s, -8 * s);
  ctx.lineTo(16 * s, 4 * s);
  ctx.closePath();
  ctx.fillStyle = '#5d7a4c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(29 * s, -10 * s, 4.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#8fb8d8';
  ctx.fill();
  ctx.strokeStyle = '#42582f';
  ctx.beginPath();
  ctx.arc(-16 * s, 2 * s, 8 * s, Math.PI * 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

function drawSoil(ctx, rect, moisture, hovered, ready) {
  const tones = ['#b98a5a', '#8f6238', '#6e4a28'];
  ctx.fillStyle = tones[moisture];
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = ready ? '#ffd94d' : '#7a5636';
  ctx.lineWidth = ready ? 3.5 : 2;
  ctx.stroke();
  if (ready) {
    ctx.fillStyle = 'rgba(255,217,77,0.16)';
    roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 14);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,38,18,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 3; i += 1) {
    const y = rect.y + (rect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, y);
    ctx.lineTo(rect.x + rect.w - 12, y);
    ctx.stroke();
  }
  if (moisture === 2) {
    ctx.fillStyle = 'rgba(140,190,230,0.5)';
    for (const dx of [24, 88, 148]) {
      ctx.beginPath();
      ctx.arc(rect.x + dx, rect.y + 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hovered) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
  }
}

// ---- particles: water droplets and harvest sparkles, purely visual ----

const particles = [];

export function burst(x, y, color, count = 16) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 90;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function droplets(x, y) {
  for (let i = 0; i < 10; i += 1) {
    particles.push({
      x: x - 12 + Math.random() * 24,
      y: y - 18,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 60,
      life: 0.45,
      age: 0,
      color: '#8fb8d8',
      size: 2.5,
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.font = `${weight} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawCalendar(ctx, garden) {
  // Once the season ends the calendar freezes on its final day: the garden's
  // day counter has already rolled past the year, and the season math wraps.
  const view = garden.over ? { ...garden, day: DAYS_PER_YEAR } : garden;
  panel(ctx, SIDEBAR.pad, 16, SIDEBAR.w - 2 * SIDEBAR.pad, 118);
  text(ctx, seasonOf(view), 28, 52, 30, INK, 'left', 'bold');
  text(ctx, `Day ${Math.min(view.day, 30)} of 30 · Year ${view.year}`, 28, 78, 16, '#6b5136');
  text(ctx, `${view.weather} · Day ${seasonDay(view)} of ${SEASON_DAYS}`, 28, 100, 15, '#6b5136');
  // Season progress: three segments, the current one filled.
  const barX = 28;
  const barW = SIDEBAR.w - 2 * SIDEBAR.pad - 24;
  const segW = barW / 3;
  SEASONS.forEach((season, i) => {
    const current = season === seasonOf(view);
    ctx.fillStyle = current ? TERRA : '#d9c9a8';
    roundRect(ctx, barX + i * segW, 110, segW - 4, 10, 5);
    ctx.fill();
  });
  // Weather glyph.
  if (garden.weather === 'Rainy') {
    ctx.fillStyle = '#8fb8d8';
    ctx.beginPath();
    ctx.arc(252, 44, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(242, 52, 3, 10);
    ctx.fillRect(250, 54, 3, 10);
    ctx.fillRect(258, 52, 3, 10);
  } else {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(252, 44, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPurse(ctx, garden) {
  panel(ctx, SIDEBAR.pad, 146, SIDEBAR.w - 2 * SIDEBAR.pad, 56);
  text(ctx, 'Coins', 28, 170, 15, '#6b5136');
  ctx.beginPath();
  ctx.arc(258, 166, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#f2b705';
  ctx.fill();
  ctx.strokeStyle = '#b98a1d';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'C', 258, 171, 13, '#7a5a10', 'center', 'bold');
  text(ctx, `${garden.coins}`, 28, 196, 24, INK, 'left', 'bold');
  text(ctx, `earned ${garden.earned}`, 272, 194, 13, '#6b5136', 'right');
}

function drawSeeds(ctx, garden, pointer) {
  text(ctx, 'SEED POUCH  ·  keys 1–4, B buys', 28, 232, 14, '#f3ead2', 'left', 'bold');
  CROPS.forEach((crop, i) => {
    const rect = packetRect(i);
    const selected = garden.tool === crop.id;
    const hovered = pointer.inside && inside(rect, pointer.x, pointer.y);
    ctx.fillStyle = selected ? '#fff6dd' : PARCHMENT;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeStyle = selected ? TERRA : PANEL_EDGE;
    ctx.stroke();
    if (hovered && !selected) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.bloom;
    roundRect(ctx, rect.x + 8, rect.y + 8, 20, 20, 5);
    ctx.fill();
    text(ctx, crop.name, rect.x + 36, rect.y + 23, 15, INK, 'left', 'bold');
    text(ctx, `×${garden.seeds[crop.id] ?? 0}`, rect.x + 150, rect.y + 23, 15, INK);
    text(ctx, `${crop.seedCost}c`, rect.x + 196, rect.y + 23, 14, '#6b5136');
    if (crop.season === seasonOf(garden)) {
      star(ctx, rect.x + rect.w - 14, rect.y + 18, 5, 8, 3.4, '#f2b705');
    }
  });
  ctx.fillStyle = '#f3ead2';
  roundRect(ctx, BUY_RECT.x, BUY_RECT.y, BUY_RECT.w, BUY_RECT.h, 8);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
  text(ctx, `+ Buy ${cropById(garden.selectedSeed).name} seed (${cropById(garden.selectedSeed).seedCost}c)`, BUY_RECT.x + BUY_RECT.w / 2, BUY_RECT.y + 24, 15, INK, 'center', 'bold');
}

function drawHarvest(ctx, garden) {
  text(ctx, 'HARVEST BASKET', 28, 538, 14, '#f3ead2', 'left', 'bold');
  panel(ctx, SIDEBAR.pad, 546, SIDEBAR.w - 2 * SIDEBAR.pad, 52);
  let x = 34;
  for (const crop of CROPS) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 8, 570, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `×${garden.harvested[crop.id] ?? 0}`, x + 20, 576, 15, INK);
    x += 62;
  }
  text(ctx, `total ${garden.harvestCount}`, 28, 592, 12, '#6b5136');
}

function drawCanPanel(ctx, garden, pointer) {
  panel(ctx, SIDEBAR.pad, 606, SIDEBAR.w - 2 * SIDEBAR.pad, 122);
  drawCan(ctx, 52, 640, 1.4, -0.15);
  text(ctx, 'Watering can', 82, 636, 16, INK, 'left', 'bold');
  text(ctx, `${garden.canWater} / ${CAN_CAPACITY} water`, 82, 658, 15, '#6b5136');
  const hovered = pointer.inside && inside(REFILL_RECT, pointer.x, pointer.y);
  ctx.fillStyle = hovered ? '#dfeeda' : '#eef3e4';
  roundRect(ctx, REFILL_RECT.x, REFILL_RECT.y, REFILL_RECT.w, REFILL_RECT.h, 8);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = LEAF;
  ctx.stroke();
  text(ctx, 'Refill at the well  (R)', REFILL_RECT.x + REFILL_RECT.w / 2, REFILL_RECT.y + 22, 15, LEAF, 'center', 'bold');
  const inHand = garden.tool === 'can' ? 'Watering Can' : `${cropById(garden.tool).name} Seed`;
  text(ctx, `In hand: ${inHand}`, 28, 720, 14, TERRA, 'left', 'bold');
}

function drawBeds(ctx, garden, pointer, time) {
  garden.plots.forEach((plot, index) => {
    const rect = plotRect(index);
    const ready = isMature(plot);
    const hovered = pointer.inside && inside(rect, pointer.x, pointer.y);
    drawSoil(ctx, rect, plot.moisture, hovered, ready);
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = stageOf(plot);
      const sway = Math.sin(time * 1.6 + index) * 1.5;
      drawPlant(ctx, crop, stage, rect.x + rect.w / 2 + sway, rect.y + rect.h - 20, 1.35);
      if (ready) {
        ctx.fillStyle = '#3a2c1c';
        roundRect(ctx, rect.x + rect.w / 2 - 34, rect.y + 10, 68, 20, 10);
        ctx.fill();
        text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 24, 12, '#ffd94d', 'center', 'bold');
      }
    } else {
      text(ctx, plot.moisture === 0 ? 'empty · dry' : `empty · ${MOISTURE_NAMES[plot.moisture].toLowerCase()}`, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 13, 'rgba(255,250,235,0.75)', 'center');
    }
  });
}

function drawTooltip(ctx, garden, pointer) {
  if (!pointer.inside) return;
  const regions = hitRegions();
  const index = regions.plots.findIndex((rect) => inside(rect, pointer.x, pointer.y));
  if (index === -1) return;
  const plot = garden.plots[index];
  const lines = plot.crop
    ? [`${cropById(plot.crop).name} — ${STAGE_NAMES[stageOf(plot)]}`, `Soil: ${MOISTURE_NAMES[plot.moisture]} · click to ${isMature(plot) ? 'harvest' : garden.tool === 'can' ? 'water' : 'water'}`]
    : [`Empty bed`, `Soil: ${MOISTURE_NAMES[plot.moisture]} · click to ${garden.tool === 'can' ? 'water' : 'plant'}`];
  const w = 230;
  const h = 48;
  let x = Math.min(pointer.x + 16, VIEW_WIDTH - w - 8);
  let y = Math.min(pointer.y + 18, VIEW_HEIGHT - h - 8);
  ctx.fillStyle = 'rgba(38,28,16,0.92)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  text(ctx, lines[0], x + 10, y + 20, 14, '#fdf6e3', 'left', 'bold');
  text(ctx, lines[1], x + 10, y + 38, 13, '#d9c9a8');
}

function drawInHand(ctx, garden, pointer) {
  if (!pointer.inside || pointer.x < GARDEN.x) return;
  if (garden.tool === 'can') {
    drawCan(ctx, pointer.x + 22, pointer.y - 6, 0.9, -0.35);
  } else {
    const crop = cropById(garden.tool);
    ctx.fillStyle = crop.bloom;
    roundRect(ctx, pointer.x + 12, pointer.y - 22, 22, 22, 5);
    ctx.fill();
    ctx.strokeStyle = PARCHMENT;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawBottomBar(ctx, garden, pointer) {
  ctx.fillStyle = 'rgba(36,53,40,0.85)';
  ctx.fillRect(GARDEN.x, 712, VIEW_WIDTH - GARDEN.x - 16, 72);
  text(ctx, garden.message, GARDEN.x + 8, 742, 16, '#fdf6e3');
  text(ctx, 'Click a bed to use the tool in hand · 1–4 seeds · 5 can · R refill · E end day', GARDEN.x + 8, 766, 13, '#b9c7a8');
  const hovered = pointer.inside && inside(END_DAY_RECT, pointer.x, pointer.y);
  ctx.fillStyle = hovered ? '#d97f4a' : TERRA;
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8a4a22';
  ctx.stroke();
  text(ctx, 'End Day  (E)', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 33, 17, '#fff6e8', 'center', 'bold');
}

function drawBackdrop(ctx) {
  ctx.fillStyle = '#243528';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Mown-grass stripes across the garden half.
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#557d42' : '#4e7a3e';
    ctx.fillRect(GARDEN.x - 8, 24 + i * 92, VIEW_WIDTH - GARDEN.x - 8, 92);
  }
  ctx.fillStyle = '#6f8f5f';
  ctx.fillRect(0, 0, SIDEBAR.w, VIEW_HEIGHT);
}

function drawTitle(ctx, garden, time) {
  drawBackdrop(ctx);
  drawCalendar(ctx, garden);
  drawPurse(ctx, garden);
  drawSeeds(ctx, garden, { inside: false, x: -100, y: -100 });
  drawHarvest(ctx, garden);
  drawCanPanel(ctx, garden, { inside: false, x: -100, y: -100 });
  drawBeds(ctx, garden, { inside: false, x: -100, y: -100 }, time);
  ctx.fillStyle = 'rgba(20,30,20,0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const cx = VIEW_WIDTH / 2 + 60;
  panel(ctx, cx - 330, 190, 660, 420);
  text(ctx, 'Sunpetal Acres', cx, 268, 52, TERRA, 'center', 'bold');
  text(ctx, 'A quiet garden, twenty beds, one season.', cx, 306, 19, INK, 'center');
  text(ctx, 'Plant seeds, keep the soil wet, and harvest each crop', cx, 340, 17, '#6b5136', 'center');
  text(ctx, 'in its favored season for a bonus. Rain is free water.', cx, 364, 17, '#6b5136', 'center');
  text(ctx, 'Click a bed to plant or water · 1–4 pick a seed · 5 the can', cx, 410, 16, INK, 'center');
  text(ctx, 'R refills the can · E ends the day · rain waters everything', cx, 434, 16, INK, 'center');
  ctx.fillStyle = TERRA;
  roundRect(ctx, cx - 150, 466, 300, 52, 12);
  ctx.fill();
  text(ctx, 'Click or press Space to start', cx, 499, 19, '#fff6e8', 'center', 'bold');
  text(ctx, 'Original art and rules, drawn in code — no two gardens alike.', cx, 566, 13, '#6b5136', 'center');
}

function drawEnd(ctx, garden) {
  drawBackdrop(ctx);
  drawCalendar(ctx, garden);
  drawPurse(ctx, garden);
  drawSeeds(ctx, garden, { inside: false, x: -100, y: -100 });
  drawHarvest(ctx, garden);
  drawCanPanel(ctx, garden, { inside: false, x: -100, y: -100 });
  drawBeds(ctx, garden, { inside: false, x: -100, y: -100 }, 0);
  ctx.fillStyle = 'rgba(20,30,20,0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const cx = VIEW_WIDTH / 2 + 60;
  panel(ctx, cx - 330, 200, 660, 400);
  text(ctx, 'Season Complete', cx, 272, 46, TERRA, 'center', 'bold');
  text(ctx, `Year ${garden.year} · 30 days of ${SEASONS.join(', ')}`, cx, 308, 17, '#6b5136', 'center');
  const rows = [
    ['Coins earned', `${garden.earned}`],
    ['Crops harvested', `${garden.harvestCount}`],
    ['Seeds planted', `${garden.plantedCount}`],
    ['Beds watered', `${garden.wateredCount}`],
    ['Coins in purse', `${garden.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 350 + i * 30;
    text(ctx, label, cx - 200, y, 18, INK);
    text(ctx, value, cx + 200, y, 18, INK, 'right', 'bold');
  });
  text(ctx, 'Press Space or click to garden another year.', cx, 542, 16, TERRA, 'center', 'bold');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(garden, screen, pointer, time, dt) {
      updateParticles(dt);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, garden, time);
      } else if (screen === SCREEN_END) {
        drawEnd(ctx, garden);
      } else {
        drawBackdrop(ctx);
        drawCalendar(ctx, garden);
        drawPurse(ctx, garden);
        drawSeeds(ctx, garden, pointer);
        drawHarvest(ctx, garden);
        drawCanPanel(ctx, garden, pointer);
        drawBeds(ctx, garden, pointer, time);
        drawParticles(ctx);
        drawTooltip(ctx, garden, pointer);
        drawInHand(ctx, garden, pointer);
        drawBottomBar(ctx, garden, pointer);
      }
    },
  };
}
