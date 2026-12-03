// A small seeded random number generator, so a seed always gives the same opening word, hints and
// embers (the screenshots depend on it).

/** Returns a function giving numbers in [0, 1) from a 32-bit seed. */
export function seededRandom(seed) {
  let a = seed >>> 0 || 0x9e3779b9;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One item of `list`, chosen by `random`. */
export function pickFrom(list, random) {
  return list[Math.floor(random() * list.length)];
}
