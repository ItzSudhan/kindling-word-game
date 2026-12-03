// The screenshot scenes behind ?shot=cover|rules|blaze|end. Each plays real words through the real
// rules (submitWord) from a fresh game, so every frame is a state a player can reach; the end
// scene lets the hint engine keep playing until the fire dies on its own.
import { createGame, PHASE, previousWord, START_WORDS, submitWord, takeHint, tickGame } from './game-state.js';
import { findHint } from './hint-engine.js';
import { pickFrom, seededRandom } from './seeded-random.js';

/** The scripted chains; tests/logic.test.mjs checks each one is legal. */
export const SHOT_CHAINS = {
  cover: ['FLAME', 'MOIST', 'TRUNK', 'BAKED', 'BLUFF', 'LUNCH', 'NERVY', 'VAPID'],
  blaze: ['FLAME', 'MOIST', 'TRUNK', 'BAKED', 'BLUFF', 'FRESH', 'CHOP', 'PERSUADING'],
  end: ['TORCH', 'CLAMP', 'LIVES', 'VAPOR', 'PUNKS', 'KNIGHT', 'GOOFY', 'YEAST', 'SQUID', 'DWARF', 'WOMB'],
};

/** The word typed but not yet played in the cover. */
export const COVER_TYPING = 'DRESS';

/** The first fire number that opens with `word`, so the scene's ?seed= link opens the same fire. */
export function fireNumberFor(word) {
  if (!START_WORDS.includes(word)) throw new Error(`${word} is not an opening word`);
  for (let seed = 1; ; seed += 1) if (pickFrom(START_WORDS, seededRandom(seed)) === word) return seed;
}

function playChain(dictionary, chain) {
  const game = createGame(dictionary, { seed: fireNumberFor(chain[0]) });
  let last = null;
  for (const word of chain.slice(1)) last = submitWord(game, word);
  return { game, last };
}

/**
 * Build the named scene. Returns the game plus what the screen shows over it: the word being
 * typed, an open panel, and the move to celebrate.
 */
export function stageShot(name, dictionary) {
  if (name === 'rules') {
    const { game } = playChain(dictionary, SHOT_CHAINS.cover.slice(0, 1));
    return { game, typing: '', panel: 'rules', celebrate: null };
  }
  if (name === 'blaze') {
    const { game, last } = playChain(dictionary, SHOT_CHAINS.blaze);
    tickGame(game, 3);
    return { game, typing: '', panel: null, celebrate: last };
  }
  if (name === 'end') {
    // The scripted chain, then everyday words a player would find, until only odd ones are
    // left; then the player hesitates and the fuse burns out.
    const { game } = playChain(dictionary, SHOT_CHAINS.end);
    let pick = 0.15;
    for (let i = 0; i < 30 && game.phase === PHASE.PLAY; i += 1) {
      const hint = findHint(dictionary, game.alphabet, previousWord(game), game.used, pick);
      if (hint === null || hint.word.length < 4 || new Set(hint.word).size < 3) break;
      submitWord(game, hint.word);
      pick = (pick + 0.37) % 1;
    }
    tickGame(game, game.fuse.total);
    return { game, typing: '', panel: 'end', celebrate: null };
  }
  // The cover: a hint taken before the last word, 19 seconds spent thinking about the next one.
  const chain = SHOT_CHAINS.cover;
  const { game } = playChain(dictionary, chain.slice(0, -1));
  takeHint(game);
  submitWord(game, chain[chain.length - 1]);
  tickGame(game, 19);
  return { game, typing: COVER_TYPING, panel: null, celebrate: null };
}
