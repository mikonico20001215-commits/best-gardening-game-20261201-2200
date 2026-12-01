// The garden's state and rules: plots, moisture, growth, wilting, coins, seeds, harvests,
// the day clock and the year. The renderer only paints this state; it never changes it.

import { BEDS, CROPS, DAY_LENGTH, DAYS_PER_SEASON, GARDENER, HARVEST_GOAL, PLOT, SEASONS, START_COINS, START_SEEDS, TOOL_CAN, TOOL_SHOVEL } from './config.js';
import { cropById, growthStage } from './crops.js';
import { growthRate, seasonName } from './seasons.js';
import { createRandom, randomInt } from './random.js';

/** A fresh plot: empty, dry soil. */
function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, dryDays: 0, wilted: false, plantedDay: -1 };
}

/** The plot rectangles, bed-major, in garden coordinates. */
export function plotRects() {
  const rects = [];
  for (const bed of BEDS) {
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        rects.push({
          x: bed.x + PLOT.padX + col * (PLOT.w + PLOT.gapX),
          y: bed.y + PLOT.padY + row * (PLOT.h + PLOT.gapY),
          w: PLOT.w,
          h: PLOT.h,
        });
      }
    }
  }
  return rects;
}

export const PLOT_RECTS = plotRects();

/** A fresh game state. */
export function createWorld(random) {
  return {
    random,
    day: 0,
    dayTime: 0,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    harvestedTotal: 0,
    soldTotal: 0,
    plots: Array.from({ length: 16 }, emptyPlot),
    gardener: { x: 640, y: 660, vx: 0, vy: 0, facing: 1, walking: false },
    tool: TOOL_CAN,
    selectedSeed: 'tomato',
    particles: [],
    popups: [],
    lastEvent: null,
    daySummary: null,
    over: false,
    won: false,
    time: 0,
  };
}

/** Reset a world in place, keeping its random generator. */
export function resetWorld(state) {
  const fresh = createWorld(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** What a plot grows into today: 0 while frozen, else the crop's loved-season speed. */
function rateFor(state, plot) {
  const crop = cropById(plot.crop);
  if (!crop) return 0;
  return growthRate(crop, seasonName(state.day));
}

/** A plot's growth stage (0-3), or -1 when empty. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.wilted) return 4;
  return growthStage(plot.progress);
}

/** Can this crop be planted today? Winter ground is frozen. */
export function canPlantToday(state) {
  return seasonName(state.day) !== 'Winter';
}

/** Plant the selected seed in a plot. Returns an event name or null. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop || plot.wilted) return null;
  if (!canPlantToday(state)) return 'frozen';
  const id = state.selectedSeed;
  if ((state.seeds[id] ?? 0) <= 0) return 'noseed';
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.progress = 0;
  plot.moisture = 25;
  plot.dryDays = 0;
  plot.plantedDay = state.day;
  spawnSoilPuff(state, index);
  return 'plant';
}

/** Water a plot: soak the soil so the crop can grow tonight. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.wilted) return null;
  if (plot.moisture >= 100) return 'soaked';
  plot.moisture = 100;
  plot.dryDays = 0;
  spawnDroplets(state, index);
  return 'water';
}

/** Harvest a ripe plot: the fruit goes into the harvest basket. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.wilted) return null;
  if (plot.progress < 1) return 'unripe';
  const crop = cropById(plot.crop);
  const amount = crop.yield;
  state.harvest[plot.crop] += amount;
  state.harvestedTotal += amount;
  spawnHarvestBurst(state, index, crop.colour);
  state.plots[index] = emptyPlot();
  return 'harvest';
}

/** Clear a wilted plant with the shovel. */
export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.wilted) return null;
  state.plots[index] = emptyPlot();
  spawnSoilPuff(state, index);
  return 'clear';
}

/** Sell everything in the harvest basket for coins. */
export function sellHarvest(state) {
  let earned = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const count = state.harvest[crop.id];
    if (count > 0) {
      earned += count * crop.price;
      sold += count;
      state.harvest[crop.id] = 0;
    }
  }
  if (sold === 0) return null;
  state.coins += earned;
  state.soldTotal += sold;
  return { earned, sold };
}

/** Buy one seed of a crop. Returns false when the gardener cannot afford it. */
export function buySeed(state, id) {
  const crop = cropById(id);
  if (!crop || state.coins < crop.seed) return false;
  state.coins -= crop.seed;
  state.seeds[id] = (state.seeds[id] ?? 0) + 1;
  return true;
}

/** Use the current tool on a plot: plant, water, harvest or clear. */
export function useToolOnPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return null;
  if (state.tool === TOOL_SHOVEL) return clearPlot(state, index);
  if (state.tool === TOOL_CAN) return waterPlot(state, index);
  // A seed tool: a ripe crop is harvested first, then the seed goes in.
  if (plot.crop && !plot.wilted && plot.progress >= 1) return harvestPlot(state, index);
  if (plot.crop) return 'occupied';
  return plantSeed(state, index);
}

/** End the day: crops grow where the soil is wet, dry soil wilts them, the season turns. */
export function endDay(state) {
  const season = seasonName(state.day);
  let grew = 0;
  let wilted = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.wilted) continue;
    const rate = rateFor(state, plot);
    const wasRipe = plot.progress >= 1;
    if (plot.moisture > 0 && rate > 0) {
      plot.progress = Math.min(1, plot.progress + rate / cropById(plot.crop).days);
      grew += 1;
    }
    if (!wasRipe && plot.progress >= 1) ripened += 1;
    plot.moisture = Math.max(0, plot.moisture - 55);
    if (plot.moisture <= 0) {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        wilted += 1;
      }
    } else {
      plot.dryDays = 0;
    }
  }
  state.day += 1;
  state.dayTime = 0;
  const newSeason = seasonName(state.day);
  const yearDone = state.day >= SEASONS.length * DAYS_PER_SEASON;
  state.daySummary = {
    day: state.day,
    season: newSeason,
    seasonChanged: newSeason !== season,
    grew, wilted, ripened,
    harvestedTotal: state.harvestedTotal,
    goal: HARVEST_GOAL,
    yearDone,
  };
  if (yearDone) {
    state.over = true;
    state.won = state.harvestedTotal >= HARVEST_GOAL;
  }
  return state.daySummary;
}

/** Move the gardener with the held keys; returns true while walking. */
export function moveGardener(state, dt, keys) {
  const g = state.gardener;
  let dx = 0;
  let dy = 0;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;
  if (dx === 0 && dy === 0) {
    g.walking = false;
    return false;
  }
  const len = Math.hypot(dx, dy);
  g.x = Math.min(1252, Math.max(96, g.x + (dx / len) * GARDENER.speed * dt));
  g.y = Math.min(700, Math.max(96, g.y + (dy / len) * GARDENER.speed * dt));
  g.facing = dx !== 0 ? Math.sign(dx) : g.facing;
  g.walking = true;
  return true;
}

/** Advance the clock: the day timer, particles and popups. Returns 'day' when the sun sets. */
export function tickWorld(state, dt) {
  state.time += dt;
  state.dayTime += dt;
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.gravity) p.vy += p.gravity * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.popups) {
    p.life -= dt;
    p.y -= 22 * dt;
  }
  state.popups = state.popups.filter((p) => p.life > 0);
  if (state.dayTime >= DAY_LENGTH && !state.over) {
    endDay(state);
    return 'day';
  }
  return null;
}

/** Floating text over a plot. */
export function addPopup(state, index, text, colour) {
  const rect = PLOT_RECTS[index];
  state.popups.push({ x: rect.x + rect.w / 2, y: rect.y + 8, text, colour: colour ?? '#fff8e7', life: 1.4 });
}

function spawnSoilPuff(state, index) {
  const rect = PLOT_RECTS[index];
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: rect.x + rect.w / 2 + (state.random() - 0.5) * 60,
      y: rect.y + rect.h - 6,
      vx: (state.random() - 0.5) * 40,
      vy: -30 - state.random() * 50,
      gravity: 120,
      life: 0.5 + state.random() * 0.3,
      size: 3 + state.random() * 4,
      colour: '#8a6d4b',
      kind: 'dot',
    });
  }
}

function spawnDroplets(state, index) {
  const rect = PLOT_RECTS[index];
  for (let i = 0; i < 16; i += 1) {
    state.particles.push({
      x: rect.x + rect.w / 2 + (state.random() - 0.5) * 90,
      y: rect.y + 12 + state.random() * rect.h * 0.55,
      vx: (state.random() - 0.5) * 30,
      vy: 120 + state.random() * 80,
      gravity: 60,
      life: 0.45 + state.random() * 0.25,
      size: 3 + state.random() * 3,
      colour: '#7ec8f7',
      kind: 'drop',
    });
  }
}

function spawnHarvestBurst(state, index, colour) {
  const rect = PLOT_RECTS[index];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2 + state.random() * 0.4;
    state.particles.push({
      x: rect.x + rect.w / 2,
      y: rect.y + rect.h / 2,
      vx: Math.cos(a) * (60 + state.random() * 60),
      vy: Math.sin(a) * (60 + state.random() * 60) - 40,
      gravity: 140,
      life: 0.6 + state.random() * 0.3,
      size: 3 + state.random() * 3,
      colour: i % 3 === 0 ? '#ffd43b' : colour,
      kind: 'dot',
    });
  }
}

/** Ambient weather particles for the current season, drifting across the garden. */
export function ambientParticles(state, style, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const seed = i * 97.13 + state.day * 13.7;
    const x = ((seed * 37.7) % 1280 + 1280) % 1280;
    const y = ((seed * 61.3 + state.time * (style.particle === 'snow' ? 22 : 14)) % 760) - 20;
    out.push({ x, y, kind: style.particle, colour: style.particleColour, size: style.particle === 'leaf' ? 7 : 4, phase: seed });
  }
  return out;
}

/** A hint for the toolbar: what the current tool does on the plot under the mouse. */
export function toolHint(state, index) {
  const plot = index === null ? null : state.plots[index];
  if (state.tool === TOOL_CAN) return plot && plot.crop && !plot.wilted ? 'Click to water this bed' : 'Watering can — pick a planted plot';
  if (state.tool === TOOL_SHOVEL) return 'Shovel — clear a wilted plant';
  if (!plot) return 'Click a plot to plant';
  if (plot.wilted) return 'Wilted! Clear it with the shovel (8)';
  if (plot.crop) return plot.progress >= 1 ? 'Ripe! Click to harvest' : 'Already planted here';
  if (!canPlantToday(state)) return 'Frozen ground — nothing grows in Winter';
  return `Plant ${cropById(state.selectedSeed)?.name ?? ''} here`;
}
