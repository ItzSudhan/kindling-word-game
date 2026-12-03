// One round of KINDLING, start to finish: the opening word, each word you play (checked, burnt,
// scored), hints, the fuse, and the three ways a fire goes out. Pure state: no drawing here.
import { burnLetters, createAlphabet, isBurnt, liveCount, VOWELS } from './burning-alphabet.js';
import { letterMask } from './dictionary.js';
import { burnFuse, createFuse, refillFuse } from './fuse-timer.js';
import { countPossible, findHint, hintClue } from './hint-engine.js';
import { pickFrom, seededRandom } from './seeded-random.js';
import { fireRating, MAX_HEAT, scoreWord } from './scoring.js';
import { checkWord } from './word-validator.js';

export const PHASE = { PLAY: 'play', OVER: 'over' };
export const HINTS_PER_GAME = 3;

/** Opening words: five or six varied letters, so the first link is easy to find. */
export const START_WORDS = [
  'FLAME', 'TORCH', 'SPARK', 'EMBER', 'BLAZE', 'SMOKE', 'FORGE', 'CHARM', 'GLINT', 'STOVE',
  'PLUME', 'BRAND', 'CRISP', 'WHISK', 'QUILT', 'JOKER', 'FABLE', 'GHOST', 'PRISM', 'MOUTH',
  'DWARF', 'FROSTY', 'BANJO', 'CLOVER', 'ZEBRA',
];

export const END_REASONS = {
  stuck: 'No word in the list can catch the spark: the fire is out.',
  fuse: 'The fuse burnt down before the next word caught.',
  douse: 'You doused the fire and banked your score.',
};

/** Start a round. `seed` picks the opening word unless `startWord` names one. */
export function createGame(dictionary, { seed = 1, startWord } = {}) {
  const random = seededRandom(seed);
  const opening = (startWord ?? pickFrom(START_WORDS, random)).toUpperCase();
  const used = new Set([opening]);
  const possible = countPossible(dictionary, 0, opening, used);
  return {
    dictionary,
    random,
    seed,
    phase: PHASE.PLAY,
    chain: [{ word: opening, sparks: '', points: null, number: 1, opening: true }],
    alphabet: createAlphabet(),
    score: 0,
    heat: 1,
    bestHeat: 1,
    hintsLeft: HINTS_PER_GAME,
    hint: null,
    fuse: createFuse(),
    used,
    possible,
    possibleHistory: [possible],
    feedback: { kind: 'info', text: `Opening word ${opening}: play a word that shares a letter with it.` },
    endReason: null,
  };
}

export function previousWord(game) {
  return game.chain[game.chain.length - 1].word;
}

/** The number the next word will have in the chain (the opening word is word 1). */
export function nextWordNumber(game) {
  return game.chain.length + 1;
}

/**
 * Play `raw` as the next word. Returns the verdict, and on success the move's score and the
 * events the screen celebrates (heat-up, max-heat, blaze, flare, vowel).
 */
export function submitWord(game, raw) {
  if (game.phase !== PHASE.PLAY) return { ok: false, verdict: 'over', message: 'The fire is out.' };
  const word = raw.toUpperCase().replace(/[^A-Z]/g, '');
  const prev = previousWord(game);
  const verdict = checkWord(word, { dictionary: game.dictionary, alphabet: game.alphabet, previousWord: prev, usedWords: game.used });
  if (!verdict.ok) {
    game.feedback = { kind: 'bad', text: verdict.message, word };
    return verdict;
  }
  const number = nextWordNumber(game);
  const points = scoreWord(word, verdict.sparks, game.heat);
  const events = [];
  if (points.clean && points.heat > game.heat) events.push(points.heat === MAX_HEAT ? 'max-heat' : 'heat-up');
  if (points.clean && game.heat === MAX_HEAT) events.push('max-heat');
  if (points.flare) events.push('flare');
  if (points.blaze) events.push('blaze');
  if ([...verdict.sparks].some((ch) => VOWELS.includes(ch))) events.push('vowel');

  game.alphabet = burnLetters(game.alphabet, verdict.sparks, number);
  game.heat = points.heat;
  game.bestHeat = Math.max(game.bestHeat, points.heat);
  game.score += points.total;
  game.chain.push({ word, sparks: verdict.sparks, points, number, opening: false });
  game.used.add(word);
  game.hint = null;
  refillFuse(game.fuse);
  game.possible = countPossible(game.dictionary, game.alphabet.burntMask, word, game.used);
  game.possibleHistory.push(game.possible);

  const burnt = [...verdict.sparks].join(', ');
  const kind = points.flare ? `Flare-up! ${burnt} burn, heat back to x1` : `Clean spark: ${burnt} burns, heat x${points.heat}`;
  const lostVowel = events.includes('vowel') ? ` Vowel lost: ${[...VOWELS].filter((v) => !isBurnt(game.alphabet, v)).length} left.` : '';
  game.feedback = { kind: 'good', text: `${word} +${points.total}. ${kind}.${lostVowel}`, word };
  if (game.possible === 0) endGame(game, 'stuck');
  return { ...verdict, points, events, number };
}

/** Spend a hint: a clue to a word that links now. */
export function takeHint(game) {
  if (game.phase !== PHASE.PLAY) return null;
  if (game.hintsLeft === 0) {
    game.feedback = { kind: 'bad', text: 'No hints left: you are on your own.' };
    return null;
  }
  const hint = findHint(game.dictionary, game.alphabet, previousWord(game), game.used, game.random());
  if (hint === null) {
    endGame(game, 'stuck');
    return null;
  }
  game.hintsLeft -= 1;
  game.hint = hint;
  game.feedback = { kind: 'hint', text: `Hint: ${hintClue(hint)}` };
  return hint;
}

/** Advance time by `dt` seconds; the fuse burns. */
export function tickGame(game, dt) {
  if (game.phase !== PHASE.PLAY) return;
  if (burnFuse(game.fuse, dt)) endGame(game, 'fuse');
}

/** End the round now, banking the score. */
export function douseFire(game) {
  if (game.phase === PHASE.PLAY) endGame(game, 'douse');
}

export function endGame(game, reason) {
  game.phase = PHASE.OVER;
  game.endReason = reason;
  game.feedback = { kind: 'info', text: END_REASONS[reason] ?? 'The fire is out.' };
}

/** Everything the results screen shows. */
export function gameSummary(game) {
  const played = game.chain.filter((link) => !link.opening);
  let best = null;
  for (const link of played) if (best === null || link.points.total > best.points.total) best = link;
  let longest = '';
  for (const link of played) if (link.word.length > longest.length) longest = link.word;
  return {
    score: game.score,
    words: played.length,
    longest,
    best,
    bestHeat: game.bestHeat,
    burnt: game.alphabet.order.length,
    live: liveCount(game.alphabet),
    clean: played.filter((link) => link.points.clean).length,
    blazes: played.filter((link) => link.points.blaze).length,
    vowelsLeft: [...VOWELS].filter((v) => !isBurnt(game.alphabet, v)).join(''),
    reason: END_REASONS[game.endReason] ?? '',
    rating: fireRating(game.score),
  };
}

/** True when `word` would use only live letters (for the typing preview). */
export function usesLiveLetters(game, word) {
  return (letterMask(word) & game.alphabet.burntMask) === 0;
}
