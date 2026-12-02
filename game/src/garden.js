// The garden itself: plots, crops, water, the calendar and the coin purse. Every rule
// lives here and nowhere else, so the renderer only ever paints what this module says.

import {
  CAN_CAPACITY,
  CROPS,
  DAYS_PER_YEAR,
  FAVORED_GROWTH_BONUS,
  FAVORED_SELL_MULT,
  RAIN_CHANCE,
  SEASONS,
  SEASON_DAYS,
  START_COINS,
  START_SEEDS,
  GARDEN,
} from './config.js';

export const TOOL_CAN = 'can';

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) || null;
}

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0 };
}

export function createGarden(random) {
  const garden = {
    random,
    day: 1,
    year: 1,
    weather: 'Sunny',
    coins: START_COINS,
    earned: 0,
    canWater: CAN_CAPACITY,
    tool: TOOL_CAN,
    selectedSeed: CROPS[0].id,
    message: 'Welcome to Sunpetal Acres. Plant a seed, keep the soil wet, harvest at maturity.',
    plots: [],
    seeds: { ...START_SEEDS },
    harvested: {},
    plantedCount: 0,
    wateredCount: 0,
    harvestCount: 0,
    over: false,
    fresh: true,
  };
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) garden.plots.push(emptyPlot());
  for (const crop of CROPS) garden.harvested[crop.id] = 0;
  return garden;
}

export function seasonOf(garden) {
  return SEASONS[Math.floor((garden.day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function seasonDay(garden) {
  return ((garden.day - 1) % SEASON_DAYS) + 1;
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  if (plot.growth >= crop.growthNeeded) return 4;
  return Math.min(3, Math.floor((plot.growth / crop.growthNeeded) * 4));
}

export function isMature(plot) {
  return plot.crop !== null && stageOf(plot) === 4;
}

export function plantAt(garden, index, seedId) {
  const plot = garden.plots[index];
  const crop = cropById(seedId);
  if (!plot || plot.crop || !crop) return false;
  if ((garden.seeds[seedId] ?? 0) <= 0) {
    garden.message = `No ${crop.name} seeds left. Buy more with the seed button.`;
    return false;
  }
  garden.seeds[seedId] -= 1;
  plot.crop = seedId;
  plot.growth = 0;
  garden.plantedCount += 1;
  garden.message = `Planted ${crop.name}. ${crop.waterNeed === 2 ? 'It needs wet soil to grow.' : 'Keep it moist and it will grow.'}`;
  return true;
}

export function waterAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  if (garden.canWater <= 0) {
    garden.message = 'The watering can is empty. Refill it at the well (R).';
    return false;
  }
  if (plot.moisture >= 2) {
    garden.message = 'That soil is already soaked.';
    return false;
  }
  garden.canWater -= 1;
  plot.moisture += 1;
  garden.wateredCount += 1;
  garden.message = plot.crop
    ? `Watered the ${cropById(plot.crop).name}.`
    : 'Watered bare soil. Plant a seed here to use it.';
  return true;
}

export function harvestAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !isMature(plot)) return 0;
  const crop = cropById(plot.crop);
  const bonus = crop.season === seasonOf(garden);
  const value = bonus ? Math.round(crop.sell * FAVORED_SELL_MULT) : crop.sell;
  garden.coins += value;
  garden.earned += value;
  garden.harvested[crop.id] += 1;
  garden.harvestCount += 1;
  plot.crop = null;
  plot.growth = 0;
  garden.message = `Harvested ${crop.name} for ${value} coins${bonus ? ' — favored-season bonus!' : ''}.`;
  return value;
}

export function applyTool(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  if (isMature(plot)) return harvestAt(garden, index) > 0;
  if (garden.tool === TOOL_CAN) return waterAt(garden, index);
  return plantAt(garden, index, garden.tool);
}

export function buySeed(garden, seedId) {
  const crop = cropById(seedId);
  if (!crop) return false;
  if (garden.coins < crop.seedCost) {
    garden.message = `A ${crop.name} seed costs ${crop.seedCost} coins.`;
    return false;
  }
  garden.coins -= crop.seedCost;
  garden.seeds[seedId] = (garden.seeds[seedId] ?? 0) + 1;
  garden.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

export function refillCan(garden) {
  if (garden.canWater === CAN_CAPACITY) {
    garden.message = 'The watering can is already full.';
    return false;
  }
  garden.canWater = CAN_CAPACITY;
  garden.message = 'Refilled the watering can at the well.';
  return true;
}

// Dawn: crops drink what the soil holds, the soil dries a little, the weather rolls,
// and the calendar turns. Water and soil carry between days: moisture never resets.
export function endDay(garden) {
  if (garden.over) return false;
  const today = seasonOf(garden);
  for (const plot of garden.plots) {
    if (plot.crop) {
      const crop = cropById(plot.crop);
      if (plot.moisture >= crop.waterNeed) {
        plot.growth += plot.moisture + (crop.season === today ? FAVORED_GROWTH_BONUS : 0);
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  garden.day += 1;
  if (garden.day > DAYS_PER_YEAR) {
    garden.over = true;
    garden.message = 'The season is over. A fine harvest, gardener.';
    return true;
  }
  garden.weather = garden.random.chance(RAIN_CHANCE) ? 'Rainy' : 'Sunny';
  if (garden.weather === 'Rainy') {
    for (const plot of garden.plots) plot.moisture = Math.min(2, plot.moisture + 1);
    garden.message = `Day ${garden.day}: rain soaked every bed.`;
  } else {
    garden.message = `Day ${garden.day}: a sunny morning in ${seasonOf(garden)}.`;
  }
  return true;
}

export function resetGarden(garden) {
  const fresh = createGarden(garden.random);
  for (const key of Object.keys(fresh)) garden[key] = fresh[key];
}
