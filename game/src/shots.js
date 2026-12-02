// Staged scenes behind ?shot=garden|start|harvest|season. Each one plays the real
// garden rules forward from a fresh garden through a fixed daily routine — harvest
// what ripened, spend the earnings on seeds, plant the empty beds, water them all —
// so the frame is what genuine play looks like and the same seed always gives the
// same frame. No purse is granted: every seed in the frame was earned or started with.

import { CROPS } from './config.js';
import { applyTool, buySeed, endDay, isMature, refillCan, resetGarden, waterAt } from './garden.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, plotRect } from './render.js';

function useTool(garden, tool) {
  garden.tool = tool;
  if (tool !== 'can') garden.selectedSeed = tool;
}

function workBed(garden, index, tool, times = 1) {
  useTool(garden, tool);
  let done = false;
  for (let i = 0; i < times; i += 1) done = applyTool(garden, index) || done;
  return done;
}

function waterAll(garden) {
  // The can holds 10; a full round needs more, so the routine refills at the well
  // whenever the can runs low, exactly as a player would between beds. Watering
  // calls waterAt directly: a click would gather a ripe crop instead, and this
  // round is for watering, not harvesting.
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (!garden.plots[i].crop) continue;
    if (garden.canWater < 2) refillCan(garden);
    waterAt(garden, i);
    waterAt(garden, i);
  }
  refillCan(garden);
}

// Which crop the routine plants next: it cycles through the four, so the beds
// hold a mixture instead of a single cheapest crop.
let rotation = 0;

// One morning's routine, in the order a player would do it: gather, replant, water.
// Buying keeps a small reserve and favors cheap seeds, so the purse is never
// emptied on one expensive packet and the pouch keeps something in it.
function tendMorning(garden) {
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (isMature(garden.plots[i])) applyTool(garden, i);
  }
  for (let i = 0; i < garden.plots.length; i += 1) {
    if (garden.plots[i].crop) continue;
    for (let k = 0; k < CROPS.length; k += 1) {
      const crop = CROPS[(rotation + k) % CROPS.length];
      const owned = (garden.seeds[crop.id] ?? 0) > 0;
      if (!owned && garden.coins - crop.seedCost < 6) continue;
      if (!owned) buySeed(garden, crop.id);
      if (workBed(garden, i, crop.id)) {
        rotation = (rotation + k + 1) % CROPS.length;
        break;
      }
    }
  }
  waterAll(garden);
}

// After the routine, buy a couple of cheap seeds to carry, as a player heading
// back to the beds would: the pouch reads stocked, not bare.
function stockPouch(garden) {
  for (const id of ['sunpetal', 'moonmelon']) {
    const crop = CROPS.find((c) => c.id === id);
    if (garden.coins > crop.seedCost) buySeed(garden, id);
  }
}

function tendDays(garden, days) {
  for (let d = 0; d < days; d += 1) {
    tendMorning(garden);
    endDay(garden);
  }
}

// One more dawn with no gathering after it: growth lands, beds sit at mixed
// stages, and the frame shows the garden mid-day instead of freshly replanted.
function closeDay(garden) {
  endDay(garden);
  waterAll(garden);
}

// Park the pointer over a bed with the can in hand, so the staged frame shows the
// watering can carried over the garden.
function parkPointer(garden, input, index) {
  const rect = plotRect(index);
  input.virtualMouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, inside: true };
  garden.tool = 'can';
}

/**
 * Set `garden` to the named scene and return the screen to draw over it. Any other
 * name stages the title scene.
 */
export function stageShot(name, garden, input) {
  resetGarden(garden);
  rotation = 0;
  if (name === 'start') {
    tendMorning(garden);
    stockPouch(garden);
    // The hand holds a seed the pouch actually has, so the title screen's
    // sidebar agrees with itself.
    useTool(garden, 'sunpetal');
    return { screen: SCREEN_TITLE };
  }
  if (name === 'harvest') {
    tendDays(garden, 9);
    tendMorning(garden);
    stockPouch(garden);
    closeDay(garden);
    parkPointer(garden, input, 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'season') {
    tendDays(garden, 30);
    garden.over = true;
    return { screen: SCREEN_END };
  }
  // The cover: a week in, beds at several stages of growth, the can in hand.
  tendDays(garden, 6);
  tendMorning(garden);
  stockPouch(garden);
  closeDay(garden);
  parkPointer(garden, input, 7);
  return { screen: SCREEN_PLAY };
}
