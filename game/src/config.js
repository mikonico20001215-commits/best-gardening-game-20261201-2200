// Every tuning number, crop and colour in one place. The garden is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of real play in one garden day before the sun sets on its own. */
export const DAY_LENGTH = 50;

/** Days in each season, and the seasons in order: a full year is 40 days. */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 10;

/** The year's harvest goal: reach it by the end of Winter to win. */
export const HARVEST_GOAL = 45;

/** Coins the gardener starts with, and what a wilted plant costs to clear. */
export const START_COINS = 40;
export const CLEAR_COST = 0;

/** Tool ids, in toolbar order. Keys 1-6 pick a seed, 7 the watering can, 8 the shovel. */
export const TOOL_CAN = 'can';
export const TOOL_SHOVEL = 'shovel';

/**
 * The six crops. days: days of watering to reach maturity. yield: fruit per harvest.
 * price: coins one fruit sells for. seed: coins one seed costs. seasons: the seasons the
 * crop loves — it grows at full speed there, half speed elsewhere, and not at all in Winter.
 * colour: the fruit's colour; leaf: the leaf colour used by its drawings.
 */
export const CROPS = [
  { id: 'strawberry', name: 'Strawberry', days: 2, yield: 3, price: 4, seed: 3, seasons: ['Spring'], colour: '#e63946', leaf: '#2f9e44', sweet: true },
  { id: 'carrot', name: 'Carrot', days: 2, yield: 2, price: 5, seed: 4, seasons: ['Spring', 'Autumn'], colour: '#f76707', leaf: '#40a02e', sweet: false },
  { id: 'tomato', name: 'Tomato', days: 3, yield: 3, price: 6, seed: 5, seasons: ['Summer'], colour: '#d6336c', leaf: '#2b8a3e', sweet: false },
  { id: 'corn', name: 'Corn', days: 3, yield: 2, price: 8, seed: 6, seasons: ['Summer'], colour: '#fab005', leaf: '#5aa843', sweet: false },
  { id: 'sunflower', name: 'Sunflower', days: 3, yield: 2, price: 7, seed: 5, seasons: ['Summer', 'Autumn'], colour: '#ffd43b', leaf: '#3d8b37', sweet: false },
  { id: 'pumpkin', name: 'Pumpkin', days: 4, yield: 1, price: 15, seed: 8, seasons: ['Autumn'], colour: '#e8590c', leaf: '#2f7d32', sweet: false },
];

/** Seeds the gardener starts the year with. */
export const START_SEEDS = { strawberry: 4, carrot: 4, tomato: 3, corn: 2, sunflower: 2, pumpkin: 1 };

/** The four beds, each 2x2 plots. Plot ids run bed-major: bed 0 plots 0-3, bed 1 plots 4-7... */
export const BEDS = [
  { x: 96, y: 92, w: 566, h: 248 },
  { x: 686, y: 92, w: 566, h: 248 },
  { x: 96, y: 364, w: 566, h: 248 },
  { x: 686, y: 364, w: 566, h: 248 },
];
export const PLOT = { w: 262, h: 104, gapX: 18, gapY: 16, padX: 10, padY: 10 };

/** The gardener's walk speed and size, in garden pixels. */
export const GARDENER = { width: 44, height: 66, speed: 300 };

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sunpatch-garden.best-harvest';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  hud: '#2b2118',
  hudText: '#fff8e7',
  panel: '#fffdf5',
  panelEdge: '#8a6d4b',
  text: '#3b2f23',
  muted: '#8a7a63',
  gold: '#f2b705',
  toolbar: '#f7ead0',
};
