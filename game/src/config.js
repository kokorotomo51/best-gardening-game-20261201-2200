// Sunpetal Acres: tuning, crops, seasons and layout. One place for every number the
// garden rules and the renderer share, so a balance change never needs a hunt.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export const CAN_CAPACITY = 10;
export const START_COINS = 24;
export const SEASON_DAYS = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const DAYS_PER_YEAR = SEASON_DAYS * SEASONS.length;
export const RAIN_CHANCE = 0.35;
// Dawn growth: a crop in its favored season gains one extra growth point, and a
// ripe crop harvested in its favored season sells for half as much again.
export const FAVORED_GROWTH_BONUS = 1;
export const FAVORED_SELL_MULT = 1.5;

// A crop's growthNeeded is the growth points that make it mature. Each dawn a crop gains
// points equal to its plot moisture (0, 1 or 2) plus a bonus point in its favored season,
// but only when the moisture reaches its waterNeed. Slow crops pay more and ask for more.
export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    seedCost: 2,
    sell: 6,
    growthNeeded: 4,
    waterNeed: 1,
    season: 'Spring',
    bloom: '#ffd94d',
    stem: '#3e7d38',
    fruit: '#ff9d2e',
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 5,
    sell: 14,
    growthNeeded: 6,
    waterNeed: 2,
    season: 'Summer',
    bloom: '#7fe3d2',
    stem: '#2e6b4f',
    fruit: '#2fae8f',
  },
  {
    id: 'cinder',
    name: 'Cinder Carrot',
    seedCost: 8,
    sell: 22,
    growthNeeded: 8,
    waterNeed: 1,
    season: 'Autumn',
    bloom: '#ff7a4d',
    stem: '#4d7a2e',
    fruit: '#e8632c',
  },
  {
    id: 'starberry',
    name: 'Starberry',
    seedCost: 12,
    sell: 35,
    growthNeeded: 11,
    waterNeed: 2,
    season: 'Summer',
    bloom: '#c99df5',
    stem: '#3a5f8a',
    fruit: '#8a4fd0',
  },
];

export const START_SEEDS = { sunpetal: 4, moonmelon: 2, cinder: 1, starberry: 1 };

// Garden geometry: the beds live right of the sidebar. Five columns, four rows.
export const GARDEN = {
  x: 324,
  y: 96,
  cols: 5,
  rows: 4,
  plotW: 176,
  plotH: 128,
  gapX: 12,
  gapY: 14,
};

export const SIDEBAR = { x: 0, y: 0, w: 300, pad: 16 };

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 budding, 4 mature.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Mature'];
export const MOISTURE_NAMES = ['Dry', 'Moist', 'Wet'];
