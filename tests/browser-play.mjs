// Plays KINDLING in a real headless Chrome through the keyboard, start to finish, and fails on any
// console error: open, close HOW TO PLAY, light a valid word, try a bad one, take a hint, douse,
// read the results, start again.
//   node tests/browser-play.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchChrome, sleep, startServer } from '../tools/cdp.mjs';
import { parseWordList } from '../game/src/dictionary.js';
import { createGame } from '../game/src/game-state.js';
import { findHint } from '../game/src/hint-engine.js';

const repo = fileURLToPath(new URL('..', import.meta.url));
const dictionary = parseWordList(readFileSync(new URL('../game/assets/words.txt', import.meta.url), 'utf8'));
const PORT = 8124;

const server = await startServer(repo, PORT);
const chrome = await launchChrome({ port: 9334 });
const page = chrome.page;
const text = (sel) => page.eval(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ''`);
const lastWord = () => page.eval(`[...document.querySelectorAll('#entry .row:first-child .tile')].map((t) => t.firstChild.textContent).join('')`);
const step = (name) => console.log(`ok - ${name}`);

try {
  assert.equal(await page.open(`http://localhost:${PORT}/index.html?seed=5`), 'play');
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), false);
  assert.match(await text('#overlay'), /HOW TO PLAY/);
  step('opens on HOW TO PLAY');

  await page.key('Enter');
  await sleep(100);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), true);
  const opening = await lastWord();
  assert.match(opening, /^[A-Z]{3,10}$/);
  step(`round starts on ${opening}`);

  const game = createGame(dictionary, { startWord: opening });
  const hint = findHint(dictionary, game.alphabet, opening, game.used, 0);
  await page.type(hint.word);
  await sleep(50);
  assert.match(await text('#entry .preview'), /sparks on/);
  await page.key('Enter');
  await sleep(150);
  assert.match(await text('#feedback'), new RegExp(`${hint.word} \\+\\d+`));
  assert.equal(await lastWord(), hint.word);
  assert.ok(Number(await text('#hud .score .value')) > 0);
  assert.equal(await page.eval('document.querySelectorAll("#chain .chain-row:not(.next)").length'), 2);
  assert.ok(await page.eval(`document.querySelector('[data-letter="${hint.sparks[0]}"]').classList.contains('burnt')`));
  step(`lit ${hint.word}, burnt ${hint.sparks}`);

  await page.type('zzqx');
  await page.key('Enter');
  await sleep(100);
  assert.equal(await page.eval('document.getElementById("feedback").className'), 'feedback bad');
  step(`refused a bad word: "${(await text('#feedback')).slice(2)}"`);

  await page.key('Escape');
  await page.key('Tab');
  await sleep(100);
  assert.match(await text('#feedback'), /Hint:/);
  step('hint shown');

  await page.key('Enter', { shift: true });
  await sleep(1700);
  assert.match(await text('#overlay'), /THE FIRE IS OUT/);
  step('douse ends the round on the results screen');

  await page.key('Enter');
  await sleep(150);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), true);
  assert.equal(await page.eval('document.querySelectorAll("#chain .chain-row:not(.next)").length'), 1);
  step('Enter starts a new round');

  assert.deepEqual(page.errors, [], `console errors:\n${page.errors.join('\n')}`);
  step('no console errors');
} finally {
  await chrome.close();
  server.kill();
}
