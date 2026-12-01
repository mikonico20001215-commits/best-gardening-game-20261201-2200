// The screenshot scenes behind ?shot=cover|water|harvest|autumn. Each one plays the real
// rules forward from a fresh world with a fixed seed and a scripted gardener — planting,
// watering and ending days — so the frame is what a short game really looks like, and the
// same seed always gives the same frame. The gardener is then walked to a good spot and
// handed the watering can, as a player would stand her.

import { CROPS, TOOL_CAN } from './config.js';
import { createWorld, endDay, harvestPlot, plantSeed, resetWorld, waterPlot } from './world.js';
import { SCREEN_PLAY } from './render.js';

/** A full seed stock for staging: the scripted gardener never runs out mid-scene. */
function stockSeeds(state) {
  state.seeds = { strawberry: 20, carrot: 20, tomato: 20, corn: 20, sunflower: 20, pumpkin: 20 };
}

/** Plant `seed` in plot `index`, watering it right away. */
function plantAndWater(state, index, seed) {
  state.selectedSeed = seed;
  state.tool = seed;
  plantSeed(state, index);
  state.tool = TOOL_CAN;
  waterPlot(state, index);
}

/** Water every planted plot that is not soaked yet. */
function waterAll(state) {
  for (let i = 0; i < 16; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !plot.wilted && plot.moisture < 100) waterPlot(state, i);
  }
}

/** Let the water droplets settle: the frame shows the garden, not the spray. */
function clearParticles(state) {
  state.particles = [];
}

/** Walk the gardener to a spot (the autopilot's last move) and hand her the can. */
function poseGardener(state, x, y, facing) {
  state.gardener.x = x;
  state.gardener.y = y;
  state.gardener.facing = facing ?? 1;
  state.gardener.walking = false;
  state.tool = TOOL_CAN;
}

/** Mid-day sun, and a fixed scene time so the plants sway the same way every run. */
function setSceneTime(state) {
  state.dayTime = 26;
  state.time = 3.7;
}

/**
 * The cover: Summer, beds at every stage — ripe strawberries and tomatoes, a tall sunflower,
 * young corn, fresh sprouts — the gardener holding her can, a full seed and harvest basket.
 */
function stageCover(state) {
  resetWorld(state);
  stockSeeds(state);
  // The cover is high Summer: the year is already ten days in when the scene opens.
  state.day = 10;
  // Day 10 (Summer 1): the Summer lovers go in first — tomato and corn ripen in 3 days.
  plantAndWater(state, 0, 'tomato');
  plantAndWater(state, 1, 'corn');
  plantAndWater(state, 2, 'strawberry');
  plantAndWater(state, 4, 'sunflower');
  plantAndWater(state, 7, 'carrot');
  endDay(state);
  // Day 11: carrots and more corn join (carrots grow slowly in Summer — still young).
  plantAndWater(state, 5, 'carrot');
  plantAndWater(state, 6, 'corn');
  plantAndWater(state, 8, 'tomato');
  plantAndWater(state, 11, 'sunflower');
  plantAndWater(state, 14, 'tomato');
  waterAll(state);
  endDay(state);
  // Day 12: sunflowers and a pumpkin for Autumn.
  plantAndWater(state, 9, 'sunflower');
  plantAndWater(state, 10, 'carrot');
  plantAndWater(state, 13, 'pumpkin');
  plantAndWater(state, 15, 'corn');
  waterAll(state);
  endDay(state);
  // Day 13: the tomato and corn are ripe — pick them for the basket, replant fresh,
  // and sow one more row of strawberries.
  harvestPlot(state, 0);
  plantAndWater(state, 0, 'tomato');
  harvestPlot(state, 1);
  plantAndWater(state, 1, 'corn');
  plantAndWater(state, 12, 'strawberry');
  waterAll(state);
  clearParticles(state);
  state.coins = 128;
  state.seeds = { strawberry: 5, carrot: 6, tomato: 4, corn: 3, sunflower: 4, pumpkin: 2 };
  poseGardener(state, 640, 352, 1);
  setSceneTime(state);
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * The watering shot: Spring morning, the gardener mid-pour over a thirsty bed, droplets in
 * the air and the soil turning dark and wet.
 */
function stageWater(state) {
  resetWorld(state);
  stockSeeds(state);
  plantAndWater(state, 0, 'strawberry');
  plantAndWater(state, 1, 'carrot');
  plantAndWater(state, 4, 'tomato');
  plantAndWater(state, 5, 'strawberry');
  endDay(state);
  plantAndWater(state, 8, 'carrot');
  plantAndWater(state, 9, 'corn');
  plantAndWater(state, 12, 'strawberry');
  waterAll(state);
  endDay(state);
  // A fresh dry morning: water everything except one plot, then pour on that one last so
  // the droplets are still in the air when the frame is taken.
  for (const plot of state.plots) plot.moisture = 0;
  for (let i = 0; i < 16; i += 1) {
    if (i !== 1) waterPlot(state, i);
  }
  state.tool = TOOL_CAN;
  waterPlot(state, 1);
  state.coins = 40;
  state.seeds = { strawberry: 2, carrot: 2, tomato: 2, corn: 2, sunflower: 2, pumpkin: 1 };
  poseGardener(state, 350, 352, 1);
  setSceneTime(state);
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * The harvest shot: high Summer, half the garden ripe at once and a full basket to sell —
 * the payoff of a well-watered week.
 */
function stageHarvest(state) {
  resetWorld(state);
  stockSeeds(state);
  // High Summer, day 12: the garden is already in full leaf when the scene opens.
  state.day = 12;
  plantAndWater(state, 0, 'tomato');
  plantAndWater(state, 1, 'tomato');
  plantAndWater(state, 2, 'strawberry');
  plantAndWater(state, 3, 'corn');
  plantAndWater(state, 4, 'corn');
  plantAndWater(state, 5, 'carrot');
  plantAndWater(state, 6, 'sunflower');
  plantAndWater(state, 7, 'carrot');
  plantAndWater(state, 8, 'strawberry');
  plantAndWater(state, 9, 'carrot');
  endDay(state);
  waterAll(state);
  endDay(state);
  plantAndWater(state, 10, 'tomato');
  plantAndWater(state, 11, 'sunflower');
  plantAndWater(state, 12, 'corn');
  plantAndWater(state, 13, 'carrot');
  plantAndWater(state, 14, 'tomato');
  plantAndWater(state, 15, 'sunflower');
  waterAll(state);
  endDay(state);
  // Pick the ripe tomatoes and corn for the basket, leave the rest glowing READY.
  harvestPlot(state, 0);
  harvestPlot(state, 1);
  harvestPlot(state, 4);
  waterAll(state);
  clearParticles(state);
  state.coins = 214;
  state.seeds = { strawberry: 3, carrot: 4, tomato: 5, corn: 2, sunflower: 3, pumpkin: 1 };
  poseGardener(state, 980, 628, -1);
  setSceneTime(state);
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * The autumn shot: late Autumn, pumpkins fat on the soil, corn and sunflowers tall, leaves
 * falling and the light gone golden — the same garden, a different season.
 */
function stageAutumn(state) {
  resetWorld(state);
  stockSeeds(state);
  // Fast-forward the year to Autumn by playing Spring and Summer quickly: plant, water,
  // harvest, and let the days turn.
  const rotation = ['tomato', 'corn', 'strawberry', 'carrot', 'sunflower', 'tomato'];
  for (let d = 0; d < 20; d += 1) {
    for (let i = 0; i < 6; i += 1) {
      const plot = state.plots[i];
      if (!plot.crop) plantAndWater(state, i, rotation[(d + i) % rotation.length]);
      if (plot.crop && plot.progress >= 1) harvestPlot(state, i);
    }
    waterAll(state);
    endDay(state);
  }
  // Autumn proper: pumpkins and corn for the season, watered daily, across all four beds.
  plantAndWater(state, 0, 'pumpkin');
  plantAndWater(state, 1, 'pumpkin');
  plantAndWater(state, 2, 'corn');
  plantAndWater(state, 3, 'sunflower');
  plantAndWater(state, 4, 'sunflower');
  plantAndWater(state, 5, 'carrot');
  plantAndWater(state, 6, 'pumpkin');
  plantAndWater(state, 7, 'corn');
  waterAll(state);
  endDay(state);
  plantAndWater(state, 8, 'corn');
  plantAndWater(state, 9, 'carrot');
  plantAndWater(state, 10, 'pumpkin');
  plantAndWater(state, 11, 'sunflower');
  plantAndWater(state, 12, 'carrot');
  plantAndWater(state, 13, 'pumpkin');
  plantAndWater(state, 14, 'corn');
  plantAndWater(state, 15, 'carrot');
  waterAll(state);
  endDay(state);
  waterAll(state);
  endDay(state);
  clearParticles(state);
  state.coins = 96;
  state.seeds = { strawberry: 2, carrot: 5, tomato: 1, corn: 4, sunflower: 3, pumpkin: 3 };
  poseGardener(state, 640, 580, 1);
  setSceneTime(state);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Set `state` to the named scene (cover, water, harvest or autumn) and return its screen. */
export function stageShot(name, state) {
  if (name === 'water') return stageWater(state);
  if (name === 'harvest') return stageHarvest(state);
  if (name === 'autumn') return stageAutumn(state);
  return stageCover(state);
}

/** The shot scenes, for the capture script. */
export const SHOTS = [
  { name: '1-cover.png', query: '?shot=cover&seed=7' },
  { name: '2-water.png', query: '?shot=water&seed=7' },
  { name: '3-harvest.png', query: '?shot=harvest&seed=7' },
  { name: '4-autumn.png', query: '?shot=autumn&seed=7' },
];
