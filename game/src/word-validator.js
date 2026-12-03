// Checks one typed word against KINDLING's rules and says why it fails, in plain words, so every
// guess gets readable feedback. The checks run in the order a player thinks about them.
import { MAX_WORD, MIN_WORD } from './dictionary.js';
import { burntLettersIn, sparkLetters } from './burning-alphabet.js';

export const VERDICT = {
  OK: 'ok',
  SHORT: 'short',
  LONG: 'long',
  BURNT: 'burnt',
  USED: 'used',
  NO_SPARK: 'no-spark',
  UNKNOWN: 'unknown',
};

/**
 * Judge `word` (upper case) for the current state.
 * @returns {{ ok: boolean, verdict: string, message: string, sparks: string }}
 */
export function checkWord(word, { dictionary, alphabet, previousWord, usedWords }) {
  const fail = (verdict, message, sparks = '') => ({ ok: false, verdict, message, sparks });
  if (word.length < MIN_WORD) return fail(VERDICT.SHORT, `Too short: words need ${MIN_WORD}+ letters`);
  if (word.length > MAX_WORD) return fail(VERDICT.LONG, `Too long: ${MAX_WORD} letters at most`);
  const ash = burntLettersIn(alphabet, word);
  if (ash.length > 0) {
    const list = [...ash].join(', ');
    return fail(VERDICT.BURNT, `${list} ${ash.length === 1 ? 'is' : 'are'} ash: burnt letters can't be used`);
  }
  if (usedWords.has(word)) return fail(VERDICT.USED, `${word} is already in the chain`);
  const sparks = sparkLetters(previousWord, word);
  if (sparks.length === 0) return fail(VERDICT.NO_SPARK, `No spark: share a letter with ${previousWord}`);
  if (!dictionary.has(word)) return fail(VERDICT.UNKNOWN, `${word} is not in the word list`, sparks);
  return { ok: true, verdict: VERDICT.OK, message: `${word} catches on ${[...sparks].join(', ')}`, sparks };
}
