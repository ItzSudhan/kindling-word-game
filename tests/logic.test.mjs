// Headless tests of KINDLING's rules and scoring: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseWordList, letterMask, maskLetters } from '../game/src/dictionary.js';
import { burnLetters, createAlphabet, isBurnt, sparkLetters, liveCount } from '../game/src/burning-alphabet.js';
import { checkWord, VERDICT } from '../game/src/word-validator.js';
import { scoreWord, fuelFor, lengthPoints, MAX_HEAT, fireRating } from '../game/src/scoring.js';
import { countPossible, countAfter, findHint, hintClue } from '../game/src/hint-engine.js';
import { createGame, submitWord, takeHint, tickGame, douseFire, gameSummary, PHASE, START_WORDS } from '../game/src/game-state.js';
import { fireNumberFor, SHOT_CHAINS } from '../game/src/shots.js';
import { fireLink, MARKS, shareText } from '../game/src/share-result.js';
import { todaysFire } from '../game/src/daily-fire.js';

const dictionary = parseWordList(readFileSync(new URL('../game/assets/words.txt', import.meta.url), 'utf8'));

test('dictionary holds everyday words and their inflections', () => {
  assert.ok(dictionary.size > 150000, `size ${dictionary.size}`);
  for (const w of ['CATS', 'BOXES', 'JUMPED', 'FLAME', 'kindling', 'Ember', 'PIZZA']) assert.ok(dictionary.has(w), w);
  for (const w of ['XQZT', 'BLORPH', 'ASDF']) assert.ok(!dictionary.has(w), w);
  assert.ok(dictionary.isCore('FLAME'));
  // Hints come from the everyday tier: frequent words, not rare ones the lexicon also knows.
  for (const w of ['FLAME', 'HOUSE', 'WATER', 'GLANCE']) assert.ok(dictionary.isEveryday(w), w);
  for (const w of ['ZOSTER', 'HIMAWAN', 'GAUZED', 'MUUMUUS']) assert.ok(!dictionary.isEveryday(w), w);
  assert.ok(dictionary.everydaySize > 10000, `everyday ${dictionary.everydaySize}`);
  assert.equal(maskLetters(letterMask('FLAME')), 'AEFLM');
});

test('every opening word is an everyday word', () => {
  for (const w of START_WORDS) assert.ok(dictionary.isCore(w), w);
});

test('spark letters are the letters shared with the previous word', () => {
  assert.equal(sparkLetters('FLAME', 'MOIST'), 'M');
  assert.equal(sparkLetters('BLUFF', 'LUNCH'), 'LU');
  assert.equal(sparkLetters('FLAME', 'DRIVO'), '');
  assert.equal(sparkLetters('TRUNK', 'TATTOO'), 'T');
});

test('burning removes letters for good and records when', () => {
  let a = createAlphabet();
  a = burnLetters(a, 'M', 2);
  a = burnLetters(a, 'LU', 3);
  assert.ok(isBurnt(a, 'M') && isBurnt(a, 'L') && isBurnt(a, 'U'));
  assert.ok(!isBurnt(a, 'E'));
  assert.equal(liveCount(a), 23);
  assert.deepEqual(a.order, ['M', 'L', 'U']);
  assert.equal(a.burntAt.L, 3);
});

test('the validator explains every refusal', () => {
  const alphabet = burnLetters(createAlphabet(), 'T', 2);
  const ctx = { dictionary, alphabet, previousWord: 'FLAME', usedWords: new Set(['FLAME', 'MOIST']) };
  assert.equal(checkWord('AM', ctx).verdict, VERDICT.SHORT);
  assert.equal(checkWord('MAST', ctx).verdict, VERDICT.BURNT);
  assert.match(checkWord('MAST', ctx).message, /T is ash/);
  assert.equal(checkWord('MOIST'.replace('T', 'S'), ctx).verdict, VERDICT.UNKNOWN);
  assert.equal(checkWord('DRUID', ctx).verdict, VERDICT.NO_SPARK);
  assert.equal(checkWord('FLAMEZZZ', ctx).verdict, VERDICT.UNKNOWN);
  const ok = checkWord('MOUSE', ctx);
  assert.ok(ok.ok);
  assert.equal(ok.sparks, 'ME');
});

test('scoring: length + fuel + blaze, times heat; clean sparks climb, flare-ups reset', () => {
  assert.equal(lengthPoints('CAT'), 3);
  assert.equal(lengthPoints('FRAGRANCE'), 24);
  assert.equal(fuelFor('QZ'), 20);
  const clean = scoreWord('MOIST', 'M', 1);
  assert.deepEqual([clean.length, clean.fuel, clean.blaze, clean.heat, clean.total], [6, 4, 0, 2, 20]);
  const flare = scoreWord('LUNCH', 'LU', 4);
  assert.equal(flare.heat, 1);
  assert.equal(flare.total, 6 + 2);
  const maxed = scoreWord('FRAGRANCE', 'F', MAX_HEAT);
  assert.equal(maxed.heat, MAX_HEAT);
  assert.equal(maxed.total, (24 + 4 + 10) * 5);
  assert.equal(fireRating(0).title, 'Damp Match');
  assert.equal(fireRating(1300).title, 'Wildfire');
});

test('a whole round: words link, letters burn, the score adds up', () => {
  const game = createGame(dictionary, { startWord: 'FLAME' });
  const before = game.possible;
  assert.ok(before > 1000);
  assert.equal(submitWord(game, 'DRUID').verdict, VERDICT.NO_SPARK);
  const first = submitWord(game, 'moist');
  assert.ok(first.ok);
  assert.equal(game.score, 20);
  assert.equal(game.heat, 2);
  assert.ok(isBurnt(game.alphabet, 'M'));
  assert.equal(submitWord(game, 'MOIST').verdict, VERDICT.BURNT);
  assert.ok(submitWord(game, 'TRUNK').ok);
  assert.equal(game.heat, 3);
  assert.ok(game.possible < before);
  assert.equal(game.possibleHistory.length, 3);
  const hint = takeHint(game);
  assert.ok(hint && checkWord(hint.word, { dictionary, alphabet: game.alphabet, previousWord: 'TRUNK', usedWords: game.used }).ok);
  assert.match(hintClue(hint), /letters, sparks on/);
  assert.equal(game.hintsLeft, 2);
  tickGame(game, 10);
  assert.equal(game.phase, PHASE.PLAY);
  tickGame(game, 100);
  assert.equal(game.phase, PHASE.OVER);
  assert.equal(game.endReason, 'fuse');
  const summary = gameSummary(game);
  assert.equal(summary.words, 2);
  assert.equal(summary.score, game.score);
});

test('the fire goes out by itself when no word can link', () => {
  const game = createGame(dictionary, { startWord: 'FLAME' });
  // Burn every letter but those of the last word except one, leaving nothing to link on.
  game.alphabet = burnLetters(game.alphabet, 'BCDGHIJKNOPQRSTUVWXYZ', 2);
  const res = submitWord(game, 'FLEA');
  assert.ok(res.ok, res.message);
  assert.equal(game.phase, PHASE.OVER);
  assert.equal(game.endReason, 'stuck');
});

test('countAfter previews the words left after a move', () => {
  const game = createGame(dictionary, { startWord: 'FLAME' });
  const after = countAfter(dictionary, game.alphabet, 'FLAME', 'MOIST', game.used);
  submitWord(game, 'MOIST');
  assert.equal(after, game.possible);
  assert.equal(countPossible(dictionary, game.alphabet.burntMask, 'MOIST', game.used), game.possible);
});

test('douse ends the round and keeps the score', () => {
  const game = createGame(dictionary, { startWord: 'TORCH' });
  submitWord(game, 'CHAIN');
  const score = game.score;
  douseFire(game);
  assert.equal(game.phase, PHASE.OVER);
  assert.equal(gameSummary(game).score, score);
});

test('every screenshot chain is a legal game', () => {
  for (const [name, chain] of Object.entries(SHOT_CHAINS)) {
    const game = createGame(dictionary, { startWord: chain[0] });
    for (const word of chain.slice(1)) {
      const res = submitWord(game, word);
      assert.ok(res.ok, `${name}: ${word}: ${res.message}`);
    }
  }
});

test('a shared result names the fire, marks every link and links back to the same fire', () => {
  const seed = fireNumberFor('FLAME');
  const game = createGame(dictionary, { seed });
  assert.equal(game.chain[0].word, 'FLAME');
  for (const word of ['MOIST', 'TRUNK', 'BAKED']) assert.ok(submitWord(game, word).ok, word);
  douseFire(game);
  const text = shareText(game, 'https://example.test/game/index.html?seed=99&x=1#end');
  const lines = text.split('\n');
  assert.equal(lines[0], `KINDLING · fire #${seed} · opened with FLAME`);
  assert.match(lines[1], new RegExp(`^${game.score} points · `));
  assert.equal([...lines[2]].filter((ch) => Object.values(MARKS).includes(ch)).length, 3);
  assert.equal(lines.at(-1), `Play the same fire: https://example.test/game/index.html?seed=${seed}`);
  assert.equal(fireLink('file:///x/index.html', 12), 'file:///x/index.html?seed=12');
  assert.match(shareText(game, 'https://example.test/', true), new RegExp(`^KINDLING · daily fire #${seed} · `));
  // Today's fire is numbered by the UTC day, 1 on 1 January 2026.
  assert.equal(todaysFire(Date.UTC(2026, 0, 1, 23, 59)), 1);
  assert.equal(todaysFire(Date.UTC(2026, 11, 4, 0, 0)), 338);
  // The same fire number gives the same opening word and the same hints.
  const again = createGame(dictionary, { seed });
  assert.equal(again.chain[0].word, 'FLAME');
  assert.deepEqual(takeHint(createGame(dictionary, { seed })), takeHint(again));
});

test('hints are deterministic for a pick value', () => {
  const a = createAlphabet();
  const h1 = findHint(dictionary, a, 'FLAME', new Set(['FLAME']), 0.3);
  const h2 = findHint(dictionary, a, 'FLAME', new Set(['FLAME']), 0.3);
  assert.deepEqual(h1, h2);
  assert.equal(h1.sparks.length, 1);
});
