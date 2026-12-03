// THE TWIST: the alphabet burns. Every word must share at least one letter with the word before
// it (its SPARK letters), and every shared letter burns out of the alphabet for the rest of the
// game. Burnt letters can never be typed again, so each link costs you a letter: link on a rare
// consonant and keep your vowels alive.
import { ALPHABET, letterMask } from './dictionary.js';

export const VOWELS = 'AEIOUY';

/** A fresh alphabet: all 26 letters alive. */
export function createAlphabet() {
  return {
    burntMask: 0,
    /** Letter -> the word number that burnt it. */
    burntAt: {},
    /** Letters in the order they burnt. */
    order: [],
  };
}

export function isBurnt(alphabet, letter) {
  return (alphabet.burntMask & letterMask(letter)) !== 0;
}

export function liveCount(alphabet) {
  return 26 - alphabet.order.length;
}

export function liveVowels(alphabet) {
  return [...VOWELS].filter((v) => !isBurnt(alphabet, v)).join('');
}

/** The letters `word` shares with `previous`: its spark letters, each once, in the order typed. */
export function sparkLetters(previous, word) {
  const prev = letterMask(previous);
  const seen = new Set();
  let out = '';
  for (const ch of word) {
    if (!seen.has(ch) && prev & letterMask(ch)) {
      seen.add(ch);
      out += ch;
    }
  }
  return out;
}

/** The burnt letters `word` tries to use, each once. */
export function burntLettersIn(alphabet, word) {
  const seen = new Set();
  let out = '';
  for (const ch of word) {
    if (!seen.has(ch) && isBurnt(alphabet, ch)) {
      seen.add(ch);
      out += ch;
    }
  }
  return out;
}

/** Burn `letters` (played on word number `turn`) and return a new alphabet. */
export function burnLetters(alphabet, letters, turn) {
  const next = { burntMask: alphabet.burntMask, burntAt: { ...alphabet.burntAt }, order: [...alphabet.order] };
  for (const ch of letters) {
    if (next.burntMask & letterMask(ch)) continue;
    next.burntMask |= letterMask(ch);
    next.burntAt[ch] = turn;
    next.order.push(ch);
  }
  return next;
}

/** Every letter, alive or burnt, for drawing the hearth. */
export function alphabetTiles(alphabet) {
  return [...ALPHABET].map((letter) => ({
    letter,
    burnt: isBurnt(alphabet, letter),
    burntAt: alphabet.burntAt[letter] ?? 0,
    vowel: VOWELS.includes(letter),
  }));
}
