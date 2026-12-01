// Keyboard and mouse input, translated into garden coordinates and actions. The canvas is
// 1280x720 logical pixels scaled to the window; clicks are mapped back into that space.
// Keys: 1-6 seeds, 7 watering can, 8 shovel, Space/Enter end the day, X sell harvest,
// B shop, M mute, R restart, WASD/arrows walk the gardener.

import { CROPS, TOOL_CAN, TOOL_SHOVEL } from './config.js';
import { PLOT_RECTS } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_SELL = 2;
export const ACTION_SHOP = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

/** The plot under a logical point, or null. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_RECTS.length; i += 1) {
    const r = PLOT_RECTS[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return null;
}

/** The toolbar item under a logical point: a seed id, 'can', 'shovel', or null. */
export function toolbarAt(x, y) {
  if (x < 16 || x > 76) return null;
  const i = Math.floor((y - 116) / 62);
  if (i < 0 || i > 7) return null;
  if (i < 6) return CROPS[i].id;
  return i === 6 ? TOOL_CAN : TOOL_SHOVEL;
}

/** The shop row under a logical point (shop panel coordinates), or null. */
export function shopRowAt(x, y) {
  if (x < 330 || x > 950) return null;
  const i = Math.floor((y - 196) / 52);
  if (i < 0 || i > 5) return null;
  return CROPS[i].id;
}

/** True when a point is on the Sell button in the bottom bar. */
export function sellButtonAt(x, y) {
  return x >= 1090 && x <= 1174 && y >= 660 && y <= 708;
}

/** True when a point is on the Shop button in the bottom bar. */
export function shopButtonAt(x, y) {
  return x >= 1184 && x <= 1268 && y >= 660 && y <= 708;
}

/** True when a point is on the title screen's Start button. */
export function startButtonAt(x, y) {
  return x >= 520 && x <= 760 && y >= 534 && y <= 574;
}

/** True when a point is on the year-end screen's Play again button. */
export function againButtonAt(x, y) {
  return x >= 520 && x <= 760 && y >= 470 && y <= 510;
}

/** Create the input state for a canvas; read it every frame, take actions once. */
export function createInput(canvas) {
  const keys = { left: false, right: false, up: false, down: false };
  let actions = 0;
  let numberKey = 0;
  let mouse = { x: -1, y: -1 };
  let click = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowLeft': case 'KeyA': keys.left = true; event.preventDefault(); break;
      case 'ArrowRight': case 'KeyD': keys.right = true; event.preventDefault(); break;
      case 'ArrowUp': case 'KeyW': keys.up = true; event.preventDefault(); break;
      case 'ArrowDown': keys.down = true; event.preventDefault(); break;
      case 'Space': case 'Enter': actions |= ACTION_CONFIRM; event.preventDefault(); break;
      case 'KeyX': actions |= ACTION_SELL; break;
      case 'KeyB': case 'Escape': actions |= ACTION_SHOP; break;
      case 'KeyM': actions |= ACTION_MUTE; break;
      case 'KeyR': actions |= ACTION_RESTART; break;
      default: break;
    }
    const digit = /^Digit([1-8])$/.exec(event.code);
    if (digit) numberKey = Number(digit[1]);
  }

  function onKeyUp(event) {
    switch (event.code) {
      case 'ArrowLeft': case 'KeyA': keys.left = false; break;
      case 'ArrowRight': case 'KeyD': keys.right = false; break;
      case 'ArrowUp': case 'KeyW': keys.up = false; break;
      case 'ArrowDown': keys.down = false; break;
      default: break;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', (event) => { mouse = toLogical(event); });
  canvas.addEventListener('mousedown', (event) => { click = toLogical(event); });
  window.addEventListener('mouseup', () => {});

  return {
    keys,
    /** The mouse position in logical garden pixels. */
    mouse() {
      return mouse;
    },
    /** The last click's logical position, once; null when there was none. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** Action flags pressed since the last read. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last number key pressed (1-8), or 0. */
    takeNumberKey() {
      const taken = numberKey;
      numberKey = 0;
      return taken;
    },
  };
}
