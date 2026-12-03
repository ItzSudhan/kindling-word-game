// What a word would do before you light it: its spark letters, which letters would burn, the
// points and heat it would earn, and how many words would still be possible afterwards. The
// player sees the cost of a move while typing it, so no rule is hidden.
import { burntLettersIn, sparkLetters } from './burning-alphabet.js';
import { MIN_WORD } from './dictionary.js';
import { previousWord } from './game-state.js';
import { countAfter } from './hint-engine.js';
import { scoreWord } from './scoring.js';

/**
 * @returns {null | { word: string, sparks: string, ash: string, inList: boolean, used: boolean,
 *   points: object | null, after: number | null }}
 */
export function previewMove(game, typing) {
  if (typing.length === 0) return null;
  const prev = previousWord(game);
  const sparks = sparkLetters(prev, typing);
  const ash = burntLettersIn(game.alphabet, typing);
  const inList = typing.length >= MIN_WORD && game.dictionary.has(typing);
  const used = game.used.has(typing);
  const playable = sparks.length > 0 && ash.length === 0 && inList && !used;
  return {
    word: typing,
    sparks,
    ash,
    inList,
    used,
    playable,
    points: sparks.length > 0 ? scoreWord(typing, sparks, game.heat) : null,
    after: playable ? countAfter(game.dictionary, game.alphabet, prev, typing, game.used) : null,
  };
}
