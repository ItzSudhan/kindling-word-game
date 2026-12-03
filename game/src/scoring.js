// Points for each word. A word earns its LENGTH points, plus FUEL for every letter it burns (rare
// letters are hard to link on, so burning them pays more; vowels pay nothing), all times HEAT.
// HEAT climbs by one (up to x5) on every CLEAN SPARK, a word that burns exactly one letter, and
// falls back to x1 on a FLARE-UP, a word that burns two or more. Words of 7+ letters BLAZE: +10.

export const MAX_HEAT = 5;
export const BLAZE_LENGTH = 7;
export const BLAZE_BONUS = 10;

/** Points for a word's length. */
const LENGTH_POINTS = [0, 0, 0, 3, 4, 6, 9, 13, 18, 24, 30];

/** Fuel a letter is worth when it burns. */
export const FUEL = {
  A: 0, E: 0, I: 0, O: 0, U: 0, Y: 1,
  R: 2, S: 2, T: 2, L: 2, N: 2, D: 2,
  B: 4, C: 4, F: 4, G: 4, H: 4, M: 4, P: 4, W: 4,
  K: 6, V: 6,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

export function lengthPoints(word) {
  return LENGTH_POINTS[Math.min(word.length, LENGTH_POINTS.length - 1)] ?? 0;
}

export function fuelFor(letters) {
  let sum = 0;
  for (const ch of letters) sum += FUEL[ch] ?? 0;
  return sum;
}

/**
 * Score a word that burns `sparks` while the heat was `heat`.
 * @returns {{ length: number, fuel: number, blaze: number, heat: number, total: number, clean: boolean, flare: boolean }}
 */
export function scoreWord(word, sparks, heat) {
  const clean = sparks.length === 1;
  const nextHeat = clean ? Math.min(MAX_HEAT, heat + 1) : 1;
  const length = lengthPoints(word);
  const fuel = fuelFor(sparks);
  const blaze = word.length >= BLAZE_LENGTH ? BLAZE_BONUS : 0;
  return {
    length,
    fuel,
    blaze,
    heat: nextHeat,
    total: (length + fuel + blaze) * nextHeat,
    clean,
    flare: !clean,
  };
}

/** The end-of-game title for a score. */
export function fireRating(score) {
  if (score >= 1200) return { title: 'Wildfire', note: 'The whole forest heard about it.' };
  if (score >= 700) return { title: 'Bonfire', note: 'Seen from three villages away.' };
  if (score >= 400) return { title: 'Hearth Keeper', note: 'A warm, steady blaze.' };
  if (score >= 180) return { title: 'Campfire', note: 'Enough to toast a marshmallow.' };
  return { title: 'Damp Match', note: 'It sputtered. Strike again!' };
}
