// What each season looks and feels like: the sky, the grass, the soil tint, what falls from
// it, and how fast crops grow. The garden visibly changes as the year turns.

import { SEASONS } from './config.js';

/** Season index (0-3) for a day number (0 = first day of Spring). */
export function seasonOf(day) {
  return Math.floor(day / 10) % 4;
}

/** The season's name for a day number. */
export function seasonName(day) {
  return SEASONS[seasonOf(day)];
}

/** Day within the season (1-10) for a day number. */
export function dayInSeason(day) {
  return (day % 10) + 1;
}

/**
 * Growth speed for a crop in a season: 1 in a loved season, 0.5 elsewhere, 0 in Winter
 * (the ground is frozen; nothing grows, so plan the year around it).
 */
export function growthRate(crop, season) {
  if (season === 'Winter') return 0;
  return crop.seasons.includes(season) ? 1 : 0.5;
}

/** The palette and weather of one season. */
export const SEASON_STYLE = {
  Spring: {
    skyTop: '#aee2ff', skyBottom: '#e8f7d9', sun: '#ffd93b',
    grass: '#7ec850', grassDark: '#5aa843', soil: '#6b4a2f', soilDark: '#4e3421',
    bedEdge: '#8a6d4b', flower: '#f7a8c4',
    particle: 'petal', particleColour: '#f7a8c4', particleCount: 26,
    label: 'Spring — blossoms drift, strawberries love it',
  },
  Summer: {
    skyTop: '#7ec8f7', skyBottom: '#dff3c0', sun: '#ffcf3d',
    grass: '#5fbf3f', grassDark: '#3f8f2e', soil: '#7a5233', soilDark: '#5a3a22',
    bedEdge: '#8a6d4b', flower: '#ffd43b',
    particle: 'pollen', particleColour: '#fff3a0', particleCount: 18,
    label: 'Summer — long sunny days, tomatoes and corn thrive',
  },
  Autumn: {
    skyTop: '#f7c873', skyBottom: '#fbe8c8', sun: '#ff9f43',
    grass: '#c98f3d', grassDark: '#a86f28', soil: '#6b4426', soilDark: '#4e2f18',
    bedEdge: '#7a5a38', flower: '#e8590c',
    particle: 'leaf', particleColour: '#e8590c', particleCount: 34,
    label: 'Autumn — falling leaves, pumpkins ripen',
  },
  Winter: {
    skyTop: '#b8c8dd', skyBottom: '#eef2f7', sun: '#fff3c4',
    grass: '#dfe8f0', grassDark: '#c3d2e0', soil: '#8a7a6a', soilDark: '#6b5d4e',
    bedEdge: '#6b5d4e', flower: '#ffffff',
    particle: 'snow', particleColour: '#ffffff', particleCount: 46,
    label: 'Winter — the ground is frozen, nothing grows',
  },
};

/** The style object for a day number. */
export function seasonStyle(day) {
  return SEASON_STYLE[seasonName(day)];
}
