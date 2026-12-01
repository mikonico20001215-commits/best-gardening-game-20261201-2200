// Everything the player sees: the sky-lit garden, the textured beds, the gardener with her
// watering can, the HUD with its seed and harvest inventories and the season calendar, and
// the title, shop, day-summary and year-end screens. It only paints state; it never changes it.

import { BEDS, CROPS, DAY_LENGTH, DAYS_PER_SEASON, FONT, HARVEST_GOAL, PALETTE, PLOT, SEASONS, TOOL_CAN, TOOL_SHOVEL } from './config.js';
import { cropById, drawCrop, drawCropIcon, drawSeedPacket, drawWilted, growthStage } from './crops.js';
import { PLOT_RECTS, plotStage } from './world.js';
import { dayInSeason, seasonName, seasonStyle } from './seasons.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

/** Deterministic speckles: the same (x, y) always gives the same pseudo-random value. */
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = `${weight ?? 'normal'} ${size}px ${FONT}`;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The wooden frame and textured soil of one bed. */
function drawBed(ctx, bed, style, day) {
  // Wooden frame: planks with grain lines and nail heads.
  ctx.fillStyle = style.bedEdge;
  roundRect(ctx, bed.x - 6, bed.y - 6, bed.w + 12, bed.h + 12, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const y = bed.y + 8 + i * (bed.h / 4);
    ctx.beginPath(); ctx.moveTo(bed.x - 2, y); ctx.lineTo(bed.x + bed.w + 2, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (const [nx, ny] of [[bed.x + 2, bed.y + 2], [bed.x + bed.w - 2, bed.y + 2], [bed.x + 2, bed.y + bed.h - 2], [bed.x + bed.w - 2, bed.y + bed.h - 2]]) {
    ctx.beginPath(); ctx.arc(nx, ny, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Inner soil of the whole bed, darker than the plots.
  const grad = ctx.createLinearGradient(bed.x, bed.y, bed.x, bed.y + bed.h);
  grad.addColorStop(0, style.soil);
  grad.addColorStop(1, style.soilDark);
  ctx.fillStyle = grad;
  roundRect(ctx, bed.x, bed.y, bed.w, bed.h, 6);
  ctx.fill();
}

/** One plot's soil: furrows, clods, pebbles and moisture, snowed over in Winter. */
function drawPlotSoil(ctx, rect, plot, style, season) {
  const moist = plot.moisture / 100;
  const base = plot.wilted ? '#5d4a33' : style.soil;
  const dark = plot.wilted ? '#453423' : style.soilDark;
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  grad.addColorStop(0, base);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  // Wet soil goes darker and glossier.
  if (moist > 0.25 && !plot.wilted) {
    ctx.fillStyle = `rgba(20,12,6,${0.28 * moist})`;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(140,200,255,0.10)';
    ctx.beginPath(); ctx.ellipse(rect.x + rect.w * 0.3, rect.y + rect.h * 0.25, rect.w * 0.2, rect.h * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Furrows: three shallow rows the seeds sit in.
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = rect.y + (rect.h * i) / 4;
    ctx.beginPath(); ctx.moveTo(rect.x + 8, y); ctx.lineTo(rect.x + rect.w - 8, y); ctx.stroke();
  }
  // Clods and pebbles, seeded by the plot's position so they never flicker.
  for (let i = 0; i < 14; i += 1) {
    const px = rect.x + 10 + hash2(rect.x + i * 31, rect.y + 7) * (rect.w - 20);
    const py = rect.y + 8 + hash2(rect.x + 3, rect.y + i * 47) * (rect.h - 16);
    const r = 2 + hash2(i, rect.x) * 3.5;
    ctx.fillStyle = hash2(i * 7, rect.y) > 0.75 ? 'rgba(200,190,170,0.5)' : 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.7, hash2(i, 5) * 3, 0, Math.PI * 2); ctx.fill();
  }
  // Dry soil cracks when a planted plot has gone thirsty.
  if (plot.crop && plot.moisture <= 0 && !plot.wilted) {
    ctx.strokeStyle = 'rgba(30,18,8,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + rect.w * 0.3, rect.y + rect.h * 0.4);
    ctx.lineTo(rect.x + rect.w * 0.42, rect.y + rect.h * 0.6);
    ctx.lineTo(rect.x + rect.w * 0.36, rect.y + rect.h * 0.8);
    ctx.moveTo(rect.x + rect.w * 0.7, rect.y + rect.h * 0.3);
    ctx.lineTo(rect.x + rect.w * 0.62, rect.y + rect.h * 0.55);
    ctx.stroke();
  }
  if (season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 6; i += 1) {
      const px = rect.x + 12 + hash2(i * 13, rect.x) * (rect.w - 24);
      ctx.beginPath(); ctx.arc(px, rect.y + 6 + hash2(i, rect.y) * 10, 4 + hash2(i, 9) * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A faint glow on the hovered plot, and a red ring on a wilted one.
  if (plot.wilted) {
    ctx.strokeStyle = 'rgba(230,57,70,0.7)';
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 7);
    ctx.stroke();
  }
}

/** The watering can, held: galvanised metal with shading, a spout and a rose head. */
function drawWateringCan(ctx, x, y, s, facing, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const tilt = Math.sin(t * 2) * 0.04 - 0.08;
  ctx.rotate(tilt);
  // Body: a shaded cylinder.
  const body = ctx.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
  body.addColorStop(0, '#8fa3b0');
  body.addColorStop(0.45, '#d7e2e8');
  body.addColorStop(0.75, '#9fb2bf');
  body.addColorStop(1, '#6b7f8c');
  ctx.fillStyle = body;
  roundRect(ctx, -s * 0.42, -s * 0.42, s * 0.84, s * 0.62, s * 0.12);
  ctx.fill();
  ctx.strokeStyle = '#5a6d7a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Spout rising to the right, with the rose head.
  ctx.strokeStyle = '#7d929f';
  ctx.lineWidth = s * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.38, -s * 0.1); ctx.quadraticCurveTo(s * 0.72, -s * 0.28, s * 0.82, -s * 0.5); ctx.stroke();
  ctx.fillStyle = '#5a6d7a';
  ctx.beginPath(); ctx.arc(s * 0.84, -s * 0.52, s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#aebfc9';
  ctx.beginPath(); ctx.arc(s * 0.84, -s * 0.52, s * 0.06, 0, Math.PI * 2); ctx.fill();
  // Handle over the top.
  ctx.strokeStyle = '#5a6d7a';
  ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.42); ctx.quadraticCurveTo(0, -s * 0.78, s * 0.32, -s * 0.42); ctx.stroke();
  // Highlight stripe on the body.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-s * 0.28, -s * 0.36, s * 0.08, s * 0.5);
  ctx.restore();
}

/** The gardener: straw hat, green apron, boots; the can in hand when it is the tool. */
function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const bob = g.walking ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 1;
  const x = g.x;
  const y = g.y - bob;
  const holdingCan = state.tool === TOOL_CAN;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, g.y + 4, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs and boots.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(x - 11, y - 18, 9, 18);
  ctx.fillRect(x + 2, y - 18, 9, 18);
  ctx.fillStyle = '#7a5233';
  ctx.beginPath(); ctx.ellipse(x - 6, y, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 7, y, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Apron dress with shading and a pocket.
  const dress = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
  dress.addColorStop(0, '#3f8f3a');
  dress.addColorStop(0.5, '#5cb85c');
  dress.addColorStop(1, '#35702e');
  ctx.fillStyle = dress;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 44);
  ctx.quadraticCurveTo(x - 18, y - 18, x - 15, y - 16);
  ctx.lineTo(x + 15, y - 16);
  ctx.quadraticCurveTo(x + 18, y - 18, x + 14, y - 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7ead0';
  ctx.fillRect(x - 8, y - 34, 16, 10);
  // Arms; the front one holds the tool.
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 13, y - 40); ctx.lineTo(x - 20, y - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13, y - 40); ctx.lineTo(x + 20, y - 28); ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(x, y - 52, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b2f23';
  ctx.beginPath(); ctx.arc(x - 4, y - 54, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4, y - 54, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d6336c';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y - 48, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Straw hat: wide brim with woven rings, domed crown, red band.
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(x, y - 60, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4d58d';
  ctx.beginPath(); ctx.ellipse(x, y - 63, 12, 7, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(160,120,40,0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(x, y - 60, 17, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d6336c';
  ctx.fillRect(x - 12, y - 64, 24, 3);
  // The watering can, carried at the side.
  if (holdingCan) {
    const handX = x + 22 * g.facing;
    drawWateringCan(ctx, handX + 6 * g.facing, y - 22, 34, g.facing, t);
  }
}

/** One ambient particle: petal, pollen, leaf or snowflake, drifting with a wobble. */
function drawAmbient(ctx, p, t) {
  const wobble = Math.sin(t * 1.5 + p.phase) * 6;
  ctx.save();
  ctx.translate(p.x + wobble, p.y);
  if (p.kind === 'snow') {
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0); ctx.moveTo(0, -p.size); ctx.lineTo(0, p.size); ctx.stroke();
  } else if (p.kind === 'leaf') {
    ctx.rotate(Math.sin(t + p.phase) * 0.8);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-p.size * 0.2, -p.size * 0.15, p.size * 0.4, p.size * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'petal') {
    ctx.rotate(p.phase);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.7, p.size * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** The top bar: title, coins, day and goal, and the 40-day season calendar. */
function drawTopBar(ctx, state, ui) {
  const style = seasonStyle(state.day);
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 70, 1280, 2);
  text(ctx, '☀ Sunpatch Garden', 16, 26, 23, PALETTE.hudText, 'bold');
  text(ctx, 'a year in the garden', 16, 52, 12, '#d8c9a8');
  // Coins.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath(); ctx.arc(268, 36, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a86f00';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', 268, 37);
  text(ctx, `${state.coins}`, 284, 36, 19, PALETTE.hudText, 'bold');
  // Day and season.
  const season = seasonName(state.day);
  text(ctx, `Day ${state.day + 1} / 40 · ${season} ${dayInSeason(state.day)}/10`, 340, 26, 16, PALETTE.hudText, 'bold');
  // The sun's progress through the day.
  const frac = Math.min(1, state.dayTime / DAY_LENGTH);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 340, 42, 180, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#ffd93b';
  roundRect(ctx, 340, 42, 180 * frac, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#ffd93b';
  ctx.beginPath(); ctx.arc(340 + 180 * frac, 45, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'sunset — Space ends the day', 528, 46, 11, '#d8c9a8');
  // Harvest goal.
  text(ctx, `Harvest ${state.harvestedTotal}/${HARVEST_GOAL}`, 700, 26, 15, PALETTE.hudText, 'bold');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 700, 40, 150, 8, 4); ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 700, 40, 150 * Math.min(1, state.harvestedTotal / HARVEST_GOAL), 8, 4); ctx.fill();
  // The season calendar: 4 seasons x 10 days, today ringed in gold.
  const calX = 868;
  const cell = 8.8;
  const gap = 0.5;
  for (let s = 0; s < 4; s += 1) {
    const gx = calX + s * (10 * (cell + gap) + 8);
    text(ctx, SEASONS[s].slice(0, 3), gx + 5 * (cell + gap), 12, 10, s === Math.floor(state.day / 10) ? '#ffd93b' : '#a99a7c', 'bold', 'center');
    for (let d = 0; d < 10; d += 1) {
      const dayNum = s * 10 + d;
      const x = gx + d * (cell + gap);
      const y = 22;
      const done = dayNum < state.day;
      const today = dayNum === state.day;
      ctx.fillStyle = done ? seasonStyle(dayNum).grass : 'rgba(255,255,255,0.12)';
      roundRect(ctx, x, y, cell, 16, 2); ctx.fill();
      if (today) {
        ctx.strokeStyle = '#ffd93b';
        ctx.lineWidth = 2;
        roundRect(ctx, x - 1, y - 1, cell + 2, 18, 3); ctx.stroke();
      }
    }
  }
  text(ctx, 'season calendar', calX + 2 * (10 * (cell + gap) + 8), 58, 10, '#a99a7c', 'normal', 'center');
}

/** The left toolbar: six seed packets, the watering can and the shovel. */
function drawToolbar(ctx, state, ui) {
  ctx.fillStyle = PALETTE.toolbar;
  roundRect(ctx, 8, 84, 76, 556, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 8, 84, 76, 556, 10); ctx.stroke();
  text(ctx, 'TOOLS', 46, 102, 11, PALETTE.muted, 'bold', 'center');
  const items = [
    ...CROPS.map((c) => ({ kind: 'seed', id: c.id, key: String(CROPS.indexOf(c) + 1) })),
    { kind: 'can', id: TOOL_CAN, key: '7' },
    { kind: 'shovel', id: TOOL_SHOVEL, key: '8' },
  ];
  items.forEach((item, i) => {
    const y = 116 + i * 62;
    const selected = state.tool === item.id;
    const x = 16;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf5';
    roundRect(ctx, x, y, 60, 54, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#d99a00' : '#c9b48a';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, x, y, 60, 54, 8); ctx.stroke();
    if (item.kind === 'seed') {
      drawSeedPacket(ctx, item.id, x + 30, y + 24, 34, 36);
      text(ctx, `×${state.seeds[item.id] ?? 0}`, x + 30, y + 48, 10, state.seeds[item.id] > 0 ? PALETTE.text : '#c0392b', 'bold', 'center');
    } else if (item.kind === 'can') {
      drawWateringCan(ctx, x + 30, y + 30, 26, 1, 0);
      text(ctx, 'water', x + 30, y + 48, 9, PALETTE.text, 'bold', 'center');
    } else {
      // Shovel: wooden handle and a steel blade.
      ctx.strokeStyle = '#8a6d4b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 22, y + 12); ctx.lineTo(x + 38, y + 34); ctx.stroke();
      ctx.fillStyle = '#9fb2bf';
      ctx.beginPath(); ctx.moveTo(x + 38, y + 34); ctx.lineTo(x + 48, y + 44); ctx.lineTo(x + 40, y + 50); ctx.lineTo(x + 32, y + 40); ctx.closePath(); ctx.fill();
      text(ctx, 'clear', x + 30, y + 48, 9, PALETTE.text, 'bold', 'center');
    }
    // Key number in the corner.
    ctx.fillStyle = '#8a7a63';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(item.key, x + 4, y + 9);
  });
  text(ctx, 'B shop', 46, 612, 11, PALETTE.muted, 'bold', 'center');
}

/** The bottom bar: seed inventory, harvest basket, sell and shop buttons. */
function drawBottomBar(ctx, state, ui) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 648, 1280, 72);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 648, 1280, 2);
  text(ctx, 'SEEDS', 16, 664, 11, '#d8c9a8', 'bold');
  CROPS.forEach((crop, i) => {
    const x = 76 + i * 92;
    drawCropIcon(ctx, crop.id, x, 686, 11);
    text(ctx, `${crop.name} ×${state.seeds[crop.id] ?? 0}`, x + 16, 686, 12, PALETTE.hudText);
  });
  text(ctx, 'HARVEST', 640, 664, 11, '#d8c9a8', 'bold');
  CROPS.forEach((crop, i) => {
    const x = 716 + i * 62;
    drawCropIcon(ctx, crop.id, x, 686, 11);
    text(ctx, `×${state.harvest[crop.id] ?? 0}`, x + 14, 686, 12, PALETTE.hudText);
  });
  // Sell button.
  const sellX = 1090;
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, sellX, 660, 84, 48, 9); ctx.fill();
  text(ctx, 'Sell (X)', sellX + 42, 678, 14, '#3b2f23', 'bold', 'center');
  text(ctx, 'harvest', sellX + 42, 696, 10, '#3b2f23', 'normal', 'center');
  // Shop button.
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 1184, 660, 84, 48, 9); ctx.fill();
  text(ctx, 'Shop (B)', 1226, 678, 14, '#1d3a12', 'bold', 'center');
  text(ctx, 'seeds', 1226, 696, 10, '#1d3a12', 'normal', 'center');
}

/** The garden floor: grass with speckles, clover and seasonal flowers, and a fence. */
function drawGardenFloor(ctx, style, day, t) {
  const grad = ctx.createLinearGradient(0, 84, 0, 648);
  grad.addColorStop(0, style.grass);
  grad.addColorStop(1, style.grassDark);
  ctx.fillStyle = grad;
  ctx.fillRect(88, 84, 1184, 564);
  // Grass speckles and blades.
  for (let i = 0; i < 260; i += 1) {
    const x = 92 + hash2(i * 17, 3) * 1176;
    const y = 88 + hash2(i * 5, 11) * 556;
    ctx.strokeStyle = hash2(i, 7) > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 5); ctx.stroke();
  }
  // Seasonal flowers and clover along the paths.
  const season = seasonName(day);
  const flowerColour = style.flower;
  for (let i = 0; i < 22; i += 1) {
    const x = 100 + hash2(i * 23, 41) * 1160;
    const y = 96 + hash2(i * 29, 53) * 532;
    if (x > 88 && x < 1268 && y > 84 && y < 644) {
      // Keep flowers out of the beds.
      const inBed = BEDS.some((b) => x > b.x - 12 && x < b.x + b.w + 12 && y > b.y - 12 && y < b.y + b.h + 12);
      if (inBed) continue;
      if (season === 'Winter') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = flowerColour;
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // A low wooden fence along the top of the garden.
  ctx.fillStyle = '#a9803e';
  ctx.fillRect(88, 84, 1184, 6);
  ctx.fillStyle = '#8a6d4b';
  for (let x = 100; x < 1272; x += 44) {
    ctx.fillRect(x, 76, 8, 16);
    ctx.beginPath(); ctx.moveTo(x, 76); ctx.lineTo(x + 4, 70); ctx.lineTo(x + 8, 76); ctx.closePath(); ctx.fill();
  }
}

/** One plot: soil, the crop at its stage, moisture shine and a growth bar. */
function drawPlot(ctx, state, index, style, t) {
  const rect = PLOT_RECTS[index];
  const plot = state.plots[index];
  const season = seasonName(state.day);
  drawPlotSoil(ctx, rect, plot, style, season);
  if (plot.crop) {
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 14;
    if (plot.wilted) {
      drawWilted(ctx, cx, baseY, 52, t);
      text(ctx, 'wilted', cx, rect.y + 14, 11, '#ffd6d6', 'bold', 'center');
    } else {
      const stage = growthStage(plot.progress);
      const s = stage === 3 ? 72 : stage === 2 ? 62 : 50;
      // The ripe glow sits behind the plant, so it never washes the leaves out.
      if (stage === 3) {
        ctx.fillStyle = 'rgba(255,212,59,0.18)';
        ctx.beginPath(); ctx.ellipse(cx, baseY - s * 0.45, s * 0.8, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      }
      drawCrop(ctx, plot.crop, stage, cx, baseY, s, t);
      if (stage === 3) {
        // A "ready" tag over the ripe plant.
        ctx.fillStyle = '#ffd43b';
        roundRect(ctx, cx - 26, rect.y + 6, 52, 16, 8); ctx.fill();
        text(ctx, 'READY', cx, rect.y + 14, 10, '#3b2f23', 'bold', 'center');
      } else {
        // Growth bar under the plant.
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(ctx, cx - 30, rect.y + rect.h - 10, 60, 5, 2.5); ctx.fill();
        ctx.fillStyle = '#8ce99a';
        roundRect(ctx, cx - 30, rect.y + rect.h - 10, 60 * plot.progress, 5, 2.5); ctx.fill();
      }
      // A thirsty plant: a drawn droplet and the word, never an emoji glyph.
      if (plot.moisture <= 0 && stage < 3) {
        ctx.fillStyle = '#7ec8f7';
        ctx.beginPath(); ctx.ellipse(rect.x + rect.w - 34, rect.y + 13, 4, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(rect.x + rect.w - 38, rect.y + 10); ctx.lineTo(rect.x + rect.w - 34, rect.y + 4); ctx.lineTo(rect.x + rect.w - 30, rect.y + 10); ctx.closePath(); ctx.fill();
        text(ctx, 'dry!', rect.x + rect.w - 26, rect.y + 14, 12, '#bfe6ff', 'bold', 'left');
      }
    }
  }
  // Hover ring.
  if (index === state.hoverPlot) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
    ctx.stroke();
  }
}

/** Floating particles (water drops, soil puffs, harvest bursts) and popups. */
function drawEffects(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.colour;
    if (p.kind === 'drop') {
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const p of state.popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    text(ctx, p.text, p.x, p.y, 15, p.colour, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

/** A dimmed overlay panel in the middle of the screen. */
function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  if (title) text(ctx, title, x + w / 2, y + 34, 26, PALETTE.text, 'bold', 'center');
}

/** The title screen. */
function drawTitle(ctx, state, best) {
  drawPanel(ctx, 340, 130, 600, 460, '☀ Sunpatch Garden');
  text(ctx, 'A year in the garden — plant, water, grow, harvest.', 640, 196, 16, PALETTE.muted, 'normal', 'center');
  const lines = [
    ['1–6', 'pick a seed packet (or click one)'],
    ['7 / click', 'watering can — soak the soil'],
    ['Click a plot', 'plant · water · harvest what is ripe'],
    ['Space', 'end the day — crops grow where the soil is wet'],
    ['X', 'sell the harvest basket for coins'],
    ['B', 'seed shop — buy more packets'],
    ['M', 'mute · R restart · WASD walk the gardener'],
  ];
  lines.forEach(([key, desc], i) => {
    const y = 232 + i * 30;
    ctx.fillStyle = '#ffe9a8';
    roundRect(ctx, 400, y - 12, 96, 24, 6); ctx.fill();
    text(ctx, key, 448, y, 13, PALETTE.text, 'bold', 'center');
    text(ctx, desc, 508, y, 14, PALETTE.text);
  });
  text(ctx, `Harvest ${HARVEST_GOAL} crops by the end of Winter to win the year.`, 640, 462, 14, '#2b8a3e', 'bold', 'center');
  text(ctx, 'Winter freezes the ground — plant for the seasons ahead.', 640, 486, 13, PALETTE.muted, 'normal', 'center');
  if (best > 0) text(ctx, `Best harvest so far: ${best}`, 640, 516, 14, PALETTE.text, 'bold', 'center');
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 520, 534, 240, 40, 10); ctx.fill();
  text(ctx, 'Start the year  ▶', 640, 554, 17, '#1d3a12', 'bold', 'center');
}

/** The seed shop overlay. */
function drawShop(ctx, state) {
  drawPanel(ctx, 300, 110, 680, 500, '🌱 Seed Shop');
  text(ctx, 'Buy packets with coins — every crop loves a different season.', 640, 168, 14, PALETTE.muted, 'normal', 'center');
  CROPS.forEach((crop, i) => {
    const y = 196 + i * 52;
    const afford = state.coins >= crop.seed;
    ctx.fillStyle = i % 2 === 0 ? '#fbf3dd' : '#fffdf5';
    roundRect(ctx, 330, y, 620, 46, 8); ctx.fill();
    drawCropIcon(ctx, crop.id, 356, y + 23, 14);
    text(ctx, crop.name, 384, y + 16, 15, PALETTE.text, 'bold');
    text(ctx, `${crop.days} days · sells ${crop.price}¢ · loves ${crop.seasons.join(' & ')}`, 384, y + 34, 12, PALETTE.muted);
    text(ctx, `you own ×${state.seeds[crop.id] ?? 0}`, 800, y + 23, 13, PALETTE.text, 'normal', 'center');
    ctx.fillStyle = afford ? '#7ec850' : '#c9b8a0';
    roundRect(ctx, 870, y + 7, 66, 32, 8); ctx.fill();
    text(ctx, `${crop.seed}¢`, 903, y + 23, 14, afford ? '#1d3a12' : '#6b5d4e', 'bold', 'center');
    text(ctx, `press ${i + 1} to buy`, 690, y + 23, 11, '#8a7a63', 'normal', 'center');
  });
  text(ctx, 'Click a price, or press its number key.  B or Esc closes the shop.', 640, 516, 13, PALETTE.muted, 'normal', 'center');
  text(ctx, `Your coins: ${state.coins}¢`, 640, 544, 15, PALETTE.text, 'bold', 'center');
}

/** The day-end summary overlay. */
function drawSummary(ctx, state) {
  const s = state.daySummary;
  if (!s) return;
  drawPanel(ctx, 390, 170, 500, 380, s.seasonChanged ? `🍂 ${s.season} arrives!` : `Day ${s.day} begins`);
  const rows = [
    [`Crops grew overnight`, `${s.grew}`],
    [`Newly ripe`, `${s.ripened}`],
    [`Plants wilted (too dry)`, `${s.wilted}`],
    [`Harvested so far`, `${s.harvestedTotal} / ${HARVEST_GOAL}`],
    [`Coins in pocket`, `${state.coins}¢`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 250 + i * 36;
    text(ctx, label, 430, y, 15, PALETTE.text);
    text(ctx, value, 850, y, 15, PALETTE.text, 'bold', 'right');
  });
  if (s.seasonChanged) {
    const style = seasonStyle(s.day);
    text(ctx, style.label, 640, 446, 14, '#2b8a3e', 'bold', 'center');
  }
  text(ctx, 'Press Space or click to keep gardening', 640, 500, 14, PALETTE.muted, 'normal', 'center');
}

/** The year-end screen. */
function drawOver(ctx, state, best) {
  const title = state.won ? '🎉 A bumper year!' : '🌧 The year is over';
  drawPanel(ctx, 340, 150, 600, 420, title);
  text(ctx, state.won
    ? `You harvested ${state.harvestedTotal} crops — the goal was ${HARVEST_GOAL}.`
    : `You harvested ${state.harvestedTotal} of the ${HARVEST_GOAL} crops the year asked for.`,
    640, 226, 16, PALETTE.text, 'normal', 'center');
  const rows = [
    ['Crops harvested', `${state.harvestedTotal}`],
    ['Crops sold', `${state.soldTotal}`],
    ['Coins left', `${state.coins}¢`],
    ['Best harvest', `${Math.max(best, state.harvestedTotal)}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 276 + i * 36;
    text(ctx, label, 400, y, 15, PALETTE.text);
    text(ctx, value, 880, y, 15, PALETTE.text, 'bold', 'right');
  });
  text(ctx, state.won ? 'The garden overflows — the village feasts all winter!' : 'Tip: water every day, and plant for the season ahead.', 640, 442, 14, PALETTE.muted, 'normal', 'center');
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, 520, 470, 240, 40, 10); ctx.fill();
  text(ctx, 'Play again  (R)', 640, 490, 17, '#1d3a12', 'bold', 'center');
}

/** The hint line at the bottom of the garden, under the beds. */
function drawHint(ctx, state, ui) {
  const hint = ui.hint ?? '';
  if (!hint) return;
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  const w = ctx.measureText(hint).width + 28;
  roundRect(ctx, 640 - w / 2, 618, w, 24, 12); ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hint, 640, 630);
}

/** Create the renderer for a canvas: scales the 1280x720 field to the window. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, ui) {
      const scale = Math.min(canvas.width / 1280, canvas.height / 720);
      const ox = (canvas.width - 1280 * scale) / 2;
      const oy = (canvas.height - 720 * scale) / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1d2b1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      const t = state.time;
      const style = seasonStyle(state.day);
      const season = seasonName(state.day);
      drawGardenFloor(ctx, style, state.day, t);
      for (const bed of BEDS) drawBed(ctx, bed, style, state.day);
      for (let i = 0; i < 16; i += 1) drawPlot(ctx, state, i, style, t);
      // Ambient weather drifts over the garden.
      const ambient = ui.ambient ?? [];
      for (const p of ambient) drawAmbient(ctx, p, t);
      drawGardener(ctx, state, t);
      drawEffects(ctx, state);
      drawHint(ctx, state, ui);
      drawToolbar(ctx, state, ui);
      drawTopBar(ctx, state, ui);
      drawBottomBar(ctx, state, ui);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, ui.best ?? 0);
      else if (screen === SCREEN_SHOP) drawShop(ctx, state);
      else if (screen === SCREEN_SUMMARY) drawSummary(ctx, state);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, ui.best ?? 0);
      if (ui.muted) {
        ctx.fillStyle = 'rgba(20,14,8,0.6)';
        roundRect(ctx, 1220, 76, 52, 22, 6); ctx.fill();
        text(ctx, 'muted', 1246, 87, 11, '#fff8e7', 'bold', 'center');
      }
    },
  };
}
