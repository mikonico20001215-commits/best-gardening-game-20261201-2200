// A small seeded random number generator (mulberry32) so a fixed seed always grows the same
// garden: the screenshot scenes and the autopilot both run on it.

/** Make a generator from a 32-bit seed; every call returns a number in [0, 1). */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an integer in [min, max] from the generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one item of an array from the generator. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}
