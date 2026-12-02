// Boot and the one loop: the garden is turn-based, so the loop only animates —
// particles drift, leaves sway — while clicks and keys drive the rules. Four screens:
// title, play, season-end, plus the staged ?shot= scenes a screenshot run paints.
//
// ?seed=N fixes the weather. ?shot=garden|start|harvest|season stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
// ?selftest=1 runs a scripted pass over the real rules and writes the results into
// the page, so a headless run can prove the game plays without a human hand.

import { CROPS } from './config.js';
import { createRandom } from './random.js';
import {
  TOOL_CAN as CAN,
  applyTool,
  buySeed,
  createGarden,
  cropById,
  endDay,
  refillCan,
  resetGarden,
} from './garden.js';
import { KEY_BUY, KEY_CONFIRM, KEY_END_DAY, KEY_REFILL, createInput } from './input.js';
import {
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_TITLE,
  burst,
  createRenderer,
  droplets,
  hitRegions,
  plotRect,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const selftest = params.has('selftest');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);

function announce(message) {
  status.textContent = message;
}

function clickSound(kind) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    clickSound.ctx = clickSound.ctx || new AudioContext();
    const ctx = clickSound.ctx;
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = kind === 'harvest' ? 660 : kind === 'plant' ? 440 : 330;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
  } catch {
    // Sound is garnish: a browser without audio still plays the whole game.
  }
}

function plotBurst(index, color) {
  const rect = plotRect(index);
  burst(rect.x + rect.w / 2, rect.y + rect.h / 2, color, 14);
}

function handleClicks(screen) {
  const regions = hitRegions();
  for (const click of input.takeClicks()) {
    if (screen === SCREEN_TITLE) return 'start';
    if (screen === SCREEN_END) return 'restart';
    const plotIndex = regions.plots.findIndex(
      (rect) => click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h,
    );
    if (plotIndex !== -1) {
      const hadCrop = garden.plots[plotIndex].crop !== null;
      const coinsBefore = garden.coins;
      if (applyTool(garden, plotIndex)) {
        if (hadCrop && garden.coins > coinsBefore) {
          clickSound('harvest');
          plotBurst(plotIndex, '#ffd94d');
        } else if (garden.tool === CAN) {
          clickSound('water');
          const rect = plotRect(plotIndex);
          droplets(rect.x + rect.w / 2, rect.y + 20);
        } else {
          clickSound('plant');
          plotBurst(plotIndex, '#9ed68a');
        }
      }
      continue;
    }
    const inRect = (rect) => click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h;
    const packetIndex = regions.packets.findIndex((rect) => inRect(rect));
    if (packetIndex !== -1) {
      const crop = CROPS[packetIndex];
      garden.tool = crop.id;
      garden.selectedSeed = crop.id;
      garden.message = `${crop.name} seed in hand. Click an empty bed to plant it.`;
      continue;
    }
    if (inRect(regions.buy)) {
      buySeed(garden, garden.selectedSeed);
      continue;
    }
    if (inRect(regions.refill)) {
      refillCan(garden);
      continue;
    }
    if (inRect(regions.endDay)) {
      return 'end-day';
    }
  }
  return null;
}

function handleKeys(screen) {
  for (const key of input.takeKeys()) {
    if (key === KEY_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_END)) {
      return screen === SCREEN_TITLE ? 'start' : 'restart';
    }
    if (screen !== SCREEN_PLAY) continue;
    if (key === KEY_END_DAY) return 'end-day';
    if (key === KEY_REFILL) refillCan(garden);
    if (key === KEY_BUY) buySeed(garden, garden.selectedSeed);
    if (key.startsWith('tool-')) {
      const slot = Number(key.slice(5));
      if (slot >= 1 && slot <= CROPS.length) {
        const crop = CROPS[slot - 1];
        garden.tool = crop.id;
        garden.selectedSeed = crop.id;
      } else if (slot === CROPS.length + 1) {
        garden.tool = CAN;
      }
    }
  }
  return null;
}

function runShot(name) {
  const scene = stageShot(name, garden, input);
  let painted = 0;
  function paint() {
    renderer.draw(garden, scene.screen, input.pointer(), 1.2, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runSelftest() {
  const lines = [];
  const check = (label, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  const g = createGarden(createRandom(7));
  check('starts with 20 beds', g.plots.length === 20);
  check('starts with coins', g.coins === 24);
  g.tool = 'sunpetal';
  check('planting spends a seed', applyTool(g, 0) && g.seeds.sunpetal === 3 && g.plots[0].crop === 'sunpetal');
  g.tool = CAN;
  check('watering spends can water', applyTool(g, 0) && g.canWater === 9 && g.plots[0].moisture === 1);
  const grew = (() => {
    const before = g.plots[0].growth;
    endDay(g);
    return g.plots[0].growth > before;
  })();
  check('a watered crop grows overnight', grew);
  check('soil dries a little each dawn', (() => {
    // A rain-free sky, so the dawn drying is what the check measures.
    const dry = createGarden({ next: () => 0.9, int: () => 0, chance: () => false, pick: (items) => items[0] });
    dry.tool = 'sunpetal';
    applyTool(dry, 0);
    dry.tool = CAN;
    applyTool(dry, 0);
    endDay(dry);
    return dry.plots[0].moisture === 0;
  })());
  check('the season ends after day 30', (() => {
    for (let i = 0; i < 40 && g.day <= 30; i += 1) endDay(g);
    return g.day === 31 && g.over === true;
  })());
  const h = createGarden(createRandom(11));
  h.tool = 'sunpetal';
  applyTool(h, 1);
  h.tool = CAN;
  applyTool(h, 1);
  applyTool(h, 1);
  let matured = false;
  for (let i = 0; i < 6 && !matured; i += 1) {
    endDay(h);
    // A ripe crop is gathered by any click, so stop watering once it is ripe.
    matured = h.plots[1].crop !== null && h.plots[1].growth >= cropById('sunpetal').growthNeeded;
    if (matured) break;
    h.tool = CAN;
    applyTool(h, 1);
    applyTool(h, 1);
  }
  check('a kept-wet crop reaches maturity', matured);
  const coinsBefore = h.coins;
  const value = (() => {
    h.tool = CAN;
    return applyTool(h, 1) ? h.coins - coinsBefore : 0;
  })();
  check('harvesting pays coins and clears the bed', value > 0 && h.plots[1].crop === null);
  check('refill restores the can', (() => {
    h.canWater = 0;
    return refillCan(h) && h.canWater === 10;
  })());
  check('buying a seed costs coins', (() => {
    const before = h.coins;
    return buySeed(h, 'moonmelon') && h.coins === before - 5;
  })());
  const pre = document.createElement('pre');
  pre.id = 'selftest-results';
  pre.textContent = lines.join('\n');
  document.body.appendChild(pre);
  document.title = lines.every((line) => line.startsWith('PASS')) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  window.__selftestDone = true;
}

function runGame() {
  let screen = SCREEN_TITLE;
  let time = 0;
  let last = performance.now();

  function startGame() {
    resetGarden(garden);
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest at maturity.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    time += dt;
    const clickAction = handleClicks(screen);
    const keyAction = handleKeys(screen);
    const action = clickAction ?? keyAction;
    if (action === 'start' || action === 'restart') startGame();
    else if (action === 'end-day' && screen === SCREEN_PLAY) {
      if (endDay(garden)) {
        announce(garden.message);
        if (garden.over) screen = SCREEN_END;
      }
    }
    renderer.draw(garden, screen, input.pointer(), time, dt);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('Sunpetal Acres is waiting for you.');
  });

  announce('Sunpetal Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (selftest) {
  runShot('garden');
  requestAnimationFrame(() => runSelftest());
} else if (shot) runShot(shot);
else runGame();
