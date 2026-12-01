// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between five screens: title, play, shop, day summary and year end.
//
// ?seed=N fixes the garden's randomness. ?shot=cover|water|harvest|autumn (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, CROPS, STEP, TOOL_CAN, TOOL_SHOVEL } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { ambientParticles, buySeed, createWorld, endDay, moveGardener, resetWorld, sellHarvest, tickWorld, toolHint, useToolOnPlot } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, ACTION_SELL, ACTION_SHOP, againButtonAt, createInput, plotAt, sellButtonAt, shopButtonAt, shopRowAt, startButtonAt, toolbarAt } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_SHOP, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { seasonStyle } from './seasons.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/**
 * The canvas backing store must match its on-screen size, or the browser upscales a tiny
 * 300x150 buffer and the whole garden turns to mush. Resize it (and the renderer) with
 * the window, capped at 2x for very dense displays.
 */
function fitCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  // Setting width/height clears the canvas, so only resize when it actually changed —
  // a stray resize event after a screenshot paint would otherwise wipe the frame.
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}
fitCanvas();
window.addEventListener('resize', fitCanvas);
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best harvest then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  const style = seasonStyle(state.day);
  const ui = {
    best: 0,
    muted: false,
    hoverPlot: null,
    hint: '',
    ambient: ambientParticles(state, style, style.particleCount),
  };
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, ui);
    painted += 1;
    if (painted >= 2) window.__shotReady = true;
    // Keep painting: a resize that resets the canvas must not leave a blank frame.
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let hoverPlot = null;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(state);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest by the end of Winter.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.harvestedTotal > best) {
      best = state.harvestedTotal;
      saveBest(best);
    }
    if (state.won) audio.win();
    announce(state.won ? `A bumper year! ${state.harvestedTotal} crops harvested.` : `The year is over. ${state.harvestedTotal} crops harvested.`);
  }

  /** Pick a tool by number key: 1-6 seeds, 7 the can, 8 the shovel. */
  function selectByNumber(n) {
    if (n >= 1 && n <= 6) {
      const crop = CROPS[n - 1];
      if (screen === SCREEN_SHOP) {
        if (buySeed(state, crop.id)) audio.coins();
        else audio.error();
        return;
      }
      state.selectedSeed = crop.id;
      state.tool = crop.id;
    } else if (n === 7) {
      state.tool = TOOL_CAN;
    } else if (n === 8) {
      state.tool = TOOL_SHOVEL;
    }
  }

  /** What happened, in sound and floating text, after a tool is used on a plot. */
  function reportUse(index, event) {
    switch (event) {
      case 'plant': audio.plant(); break;
      case 'water': audio.water(); break;
      case 'harvest': audio.harvest(); break;
      case 'clear': audio.clear(); break;
      case 'frozen': audio.error(); announce('The ground is frozen — nothing grows in Winter.'); break;
      case 'noseed': audio.error(); announce('No seeds of that kind left — buy more in the shop (B).'); break;
      case 'soaked': audio.error(); break;
      case 'unripe': audio.error(); announce('Not ripe yet — keep watering.'); break;
      case 'occupied': audio.error(); break;
      default: break;
    }
  }

  function handleClick(point) {
    if (!point) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      if (startButtonAt(point.x, point.y)) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (againButtonAt(point.x, point.y)) startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_SHOP) {
      const row = shopRowAt(point.x, point.y);
      if (row) {
        if (buySeed(state, row)) audio.coins();
        else audio.error();
      }
      return;
    }
    // Play screen: toolbar, buttons, then plots.
    const tool = toolbarAt(point.x, point.y);
    if (tool) {
      if (tool === TOOL_CAN) state.tool = TOOL_CAN;
      else if (tool === TOOL_SHOVEL) state.tool = TOOL_SHOVEL;
      else {
        state.selectedSeed = tool;
        state.tool = tool;
      }
      return;
    }
    if (sellButtonAt(point.x, point.y)) {
      const sold = sellHarvest(state);
      if (sold) {
        audio.coins();
        announce(`Sold ${sold.sold} crops for ${sold.earned} coins.`);
      } else {
        audio.error();
        announce('The harvest basket is empty.');
      }
      return;
    }
    if (shopButtonAt(point.x, point.y)) {
      screen = SCREEN_SHOP;
      return;
    }
    const plot = plotAt(point.x, point.y);
    if (plot !== null) {
      const event = useToolOnPlot(state, plot);
      reportUse(plot, event);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const number = input.takeNumberKey();
    if (number) selectByNumber(number);
    if (actions & ACTION_MUTE) {
      audio.toggleMute();
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_TITLE)) {
      startGame();
      return;
    }
    if (actions & ACTION_SHOP) {
      if (screen === SCREEN_PLAY) screen = SCREEN_SHOP;
      else if (screen === SCREEN_SHOP) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
      const sold = sellHarvest(state);
      if (sold) {
        audio.coins();
        announce(`Sold ${sold.sold} crops for ${sold.earned} coins.`);
      } else {
        audio.error();
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_SUMMARY) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) {
        const summary = endDay(state);
        audio.dayEnd();
        if (state.over) endGame();
        else {
          screen = SCREEN_SUMMARY;
          announce(`Day ${summary.day} begins. ${summary.grew} crops grew, ${summary.wilted} wilted.`);
        }
      }
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    moveGardener(state, STEP, input.keys);
    const event = tickWorld(state, STEP);
    if (event === 'day') {
      audio.dayEnd();
      if (state.over) endGame();
      else {
        screen = SCREEN_SUMMARY;
        announce(`Day ${state.daySummary.day} begins.`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick(input.takeClick());
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The garden still sways behind the title and overlays.
      state.time += 1 / 60;
    }
    const mouse = input.mouse();
    hoverPlot = screen === SCREEN_PLAY ? plotAt(mouse.x, mouse.y) : null;
    state.hoverPlot = hoverPlot;
    const style = seasonStyle(state.day);
    renderer.draw(state, screen, {
      best,
      muted: audio.muted,
      hoverPlot,
      hint: screen === SCREEN_PLAY ? toolHint(state, hoverPlot) : '',
      ambient: ambientParticles(state, style, style.particleCount),
    });
  }

  // Leaving the tab pauses the game on its own: requestAnimationFrame stops while the tab
  // is hidden, so the sun simply waits for the gardener to come back.

  announce('Sunpatch Garden. Press Space or click to start the year.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
