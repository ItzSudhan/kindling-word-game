// Reads the dictionary for the player: how many everyday words could still catch the spark (the
// WORDS STILL POSSIBLE meter), how many would remain after a word you are typing, whether the
// fire is dead (no word can link any more), and a hint when you are stuck.
import { letterMask } from './dictionary.js';
import { sparkLetters } from './burning-alphabet.js';
import { FUEL, lengthPoints } from './scoring.js';

// Words a hint never suggests (ROT13, so the list itself reads as noise).
const HINT_BLOCK = new Set(
  'shpx shpxf shpxrq fuvg fuvgf phag phagf gjng qvpx qvpxf pbpx pbpxf ovgpu cvff cvffrq nefr nffubyr jnax jnaxre fyhg jubert snt sntf snttbg avttre avttn ergneq xvxr fcvp puvax qlxr'
    .split(' ')
    .map((w) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 65))),
);

/** A fixed scramble of a word, so equally good hints are not all from the start of the alphabet. */
function wordHash(word) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i += 1) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  return h >>> 0;
}

function popcount(n) {
  let c = 0;
  while (n) {
    n &= n - 1;
    c += 1;
  }
  return c;
}

/** Everyday words that use no burnt letter and share a live letter with `previousWord`. */
export function countPossible(dictionary, burntMask, previousWord, usedWords) {
  const link = letterMask(previousWord) & ~burntMask;
  if (link === 0) return 0;
  const masks = dictionary.coreMasks;
  let count = 0;
  for (let i = 0; i < masks.length; i += 1) {
    const m = masks[i];
    if ((m & burntMask) === 0 && (m & link) !== 0) count += 1;
  }
  for (const used of usedWords) {
    const m = letterMask(used);
    if (dictionary.isCore(used) && (m & burntMask) === 0 && (m & link) !== 0) count -= 1;
  }
  return Math.max(0, count);
}

/** How many words would still be possible if `word` were played now. */
export function countAfter(dictionary, alphabet, previousWord, word, usedWords) {
  const sparks = sparkLetters(previousWord, word);
  const burnt = alphabet.burntMask | letterMask(sparks);
  const used = new Set(usedWords);
  used.add(word);
  return countPossible(dictionary, burnt, word, used);
}

/**
 * A word that would link now, preferring a clean spark (one burnt letter) on a costly consonant,
 * so the hint also teaches the strategy. `pick` is a 0..1 number choosing among the best few.
 * @returns {{ word: string, sparks: string } | null}
 */
export function findHint(dictionary, alphabet, previousWord, usedWords, pick = 0) {
  const burnt = alphabet.burntMask;
  const link = letterMask(previousWord) & ~burnt;
  if (link === 0) return null;
  const masks = dictionary.coreMasks;
  const ranked = [];
  for (let i = 0; i < masks.length; i += 1) {
    const m = masks[i];
    if ((m & burnt) !== 0 || (m & link) === 0) continue;
    const word = dictionary.core[i];
    if (usedWords.has(word) || HINT_BLOCK.has(word)) continue;
    const shared = popcount(m & link);
    const sparks = sparkLetters(previousWord, word);
    const lengthFit = word.length >= 4 && word.length <= 7 ? 12 : 0;
    const vowelCost = /[AEIOU]/.test(sparks) ? 8 : 0;
    // A word the player knows beats a clever one: the most frequent words first, then the rest of
    // the spell checker's lexicon, then anything else that links.
    const everyday = dictionary.isEveryday(word) ? 100 : dictionary.isCommon(word) ? 40 : 0;
    const value = everyday + (shared === 1 ? 20 : 0) + lengthFit + Math.min(lengthPoints(word), 9) + (FUEL[sparks[0]] ?? 0) - vowelCost - shared * 3;
    ranked.push({ word, sparks, value, order: wordHash(word) });
  }
  if (ranked.length === 0) return null;
  ranked.sort((a, b) => b.value - a.value || a.order - b.order);
  const top = ranked.slice(0, Math.min(12, ranked.length));
  const chosen = top[Math.min(top.length - 1, Math.floor(pick * top.length))];
  return { word: chosen.word, sparks: chosen.sparks };
}

/** The clue a hint shows: never the whole word. */
export function hintClue(hint) {
  const shown = hint.word[0] + ' –'.repeat(hint.word.length - 1);
  return `${shown}  (${hint.word.length} letters, sparks on ${[...hint.sparks].join(', ')})`;
}
