// The markup every view shares: letter tiles in each size (with their fuel numbers), whole words
// as small tiles with their spark letters lit, the flame icon of the heat meter, and counts.
import { FUEL } from './scoring.js';

/** A small letter tile; `kind` is '', 'spark' or 'ash'. */
export function miniTile(letter, kind = '') {
  return `<span class="mini ${kind}">${letter}</span>`;
}

/** A word as small tiles, its spark letters lit. */
export function miniWord(word, sparks = '') {
  return [...word].map((ch) => miniTile(ch, sparks.includes(ch) ? 'spark' : '')).join('');
}

/** A full letter tile for the word rows, with its fuel number. */
export function wordTile(letter, classes = '') {
  return `<span class="tile ${classes}">${letter}<span class="fuel">${FUEL[letter] ?? 0}</span></span>`;
}

/** A flame icon; dim when `on` is false. */
export function flameIcon(on = true) {
  return `<svg class="${on ? '' : 'off'}" viewBox="0 0 26 40" aria-hidden="true"><path d="M13 1c2 8 12 13 12 25a12 12 0 0 1-24 0C1 18 7 15 8 7c3 3 4 7 4 10 3-4 3-10 1-16z" fill="#ff7a1f"/><path d="M13 17c1 5 7 7 7 14a7 7 0 0 1-14 0c0-5 4-6 4-10 2 2 3 4 3 6 1-3 1-6 0-10z" fill="#ffd27a"/></svg>`;
}

/** Format a whole number with thousands separators. */
export function formatCount(n) {
  return n.toLocaleString('en-US');
}
