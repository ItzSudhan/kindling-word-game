// Plays KINDLING in a real headless Chrome through the keyboard, start to finish, and fails on any
// console error: open, close HOW TO PLAY, light a valid word, try a bad one, take a hint, douse,
// read the results, copy them, replay the same fire, then play a fresh one to the end.
//   node tests/browser-play.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchChrome, sleep, startServer } from '../tools/cdp.mjs';
import { parseWordList } from '../game/src/dictionary.js';
import { createGame, submitWord } from '../game/src/game-state.js';
import { findHint } from '../game/src/hint-engine.js';
import { todaysFire } from '../game/src/daily-fire.js';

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

  await page.key('?');
  await sleep(50);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), true);
  await page.key('?');
  await sleep(50);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), false);
  step('? toggles HOW TO PLAY');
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

  assert.match(await text('#overlay .card-foot .note'), new RegExp(`^Fire #5, opened with ${opening}`));
  await page.key('c');
  await sleep(300);
  assert.match(await text('#overlay [data-action="share"]'), /Copied!|Copy failed/);
  step(`C copies the result: "${(await text('#overlay [data-action="share"]')).slice(1)}"`);

  await page.key('r');
  await sleep(150);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), true);
  assert.equal(await lastWord(), opening);
  assert.equal(await page.eval('document.querySelectorAll("#chain .chain-row:not(.next)").length'), 1);
  assert.equal(await page.eval('[...document.querySelectorAll(".tile.burnt")].length'), 0);
  step(`R replays fire #5 from ${opening}`);

  await page.key('Enter', { shift: true });
  await sleep(1700);
  await page.key('Enter');
  await sleep(150);
  assert.equal(await page.eval('document.getElementById("overlay").hidden'), true);
  assert.equal(await page.eval('document.querySelectorAll("#chain .chain-row:not(.next)").length'), 1);
  step('Enter starts a new round');

  // A whole round to the natural end: a Node copy of the game picks each legal word in step.
  const opening2 = await lastWord();
  const twin = createGame(dictionary, { startWord: opening2 });
  let words = 0;
  for (let i = 0; i < 40 && twin.phase === 'play'; i += 1) {
    const h = findHint(dictionary, twin.alphabet, twin.chain[twin.chain.length - 1].word, twin.used, (i * 0.37) % 1);
    if (h === null) break;
    submitWord(twin, h.word);
    if (i === 0) {
      // The mouse alone: click the tiles, a stray live letter, ⌫ erase, then the light-it button.
      const click = (sel) => page.eval(`document.querySelector(${JSON.stringify(sel)}).click()`);
      for (const ch of h.word) await click(`#alphabet [data-letter="${ch}"]`);
      await click('#alphabet .tile:not(.burnt)');
      await click('#controls-bar [data-action="erase"]');
      assert.equal(await page.eval(`[...document.querySelectorAll('#entry .row:nth-child(2) .tile')].map((t) => t.firstChild.textContent).join('')`), h.word);
      await click('#controls-bar [data-action="submit"]');
      await sleep(100);
      assert.equal(await lastWord(), h.word);
      step(`lit ${h.word} with the mouse alone (tiles, ⌫ erase, light it)`);
    } else {
      await page.type(h.word);
      await page.key('Enter');
    }
    words += 1;
  }
  await sleep(1800);
  assert.equal(twin.phase, 'over');
  assert.match(await text('#overlay'), /THE FIRE IS OUT/);
  assert.match(await text('#overlay'), /No word in the list can catch the spark/);
  assert.match(await text('#overlay .end-score .big'), new RegExp(`^${twin.score}$`));
  step(`played a full round of ${words} words to a dead fire, score ${twin.score}`);

  // The sound switch in the top bar: off, kept across a reload, then on again.
  const soundLabel = () => page.eval(`document.querySelector('#hud .sound-btn').getAttribute('aria-label')`);
  await page.eval(`document.querySelector('#hud [data-action="sound"]').click()`);
  assert.match(await soundLabel(), /^Sound off/);
  assert.equal(await page.open(`http://localhost:${PORT}/index.html?seed=5`), 'play');
  assert.match(await soundLabel(), /^Sound off/);
  await page.eval(`document.querySelector('#hud [data-action="sound"]').click()`);
  assert.match(await soundLabel(), /^Sound on/);
  step('the sound switch turns sound off, remembers it, and back on');

  // With no ?seed= the first round is today's fire, the same opening word for everyone.
  assert.equal(await page.open(`http://localhost:${PORT}/index.html`), 'play');
  const today = todaysFire();
  const daily = createGame(dictionary, { seed: today });
  assert.match(await text('#overlay .card-foot'), new RegExp(`Daily fire #${today} opens with ${daily.chain[0].word}`));
  assert.match(await text('#chain .chain-row'), new RegExp(`daily fire #${today}`));
  assert.equal(await lastWord(), daily.chain[0].word);
  step(`no seed opens today's fire, daily fire #${today} from ${daily.chain[0].word}`);

  // A system that asks for less motion: the burning tiles stop flickering.
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  assert.equal(await page.open(`http://localhost:${PORT}/index.html?seed=5`), 'play');
  const calmFlicker = await page.eval(`(() => { const t = document.createElement('div'); t.className = 'tile will-burn'; document.body.append(t); const s = getComputedStyle(t); const r = [s.animationDuration, s.animationIterationCount].join(' '); t.remove(); return r; })()`);
  assert.equal(calmFlicker, '1e-05s 1');
  step(`reduced motion stills the flicker (${calmFlicker})`);

  assert.deepEqual(page.errors, [], `console errors:\n${page.errors.join('\n')}`);
  step('no console errors');
} finally {
  await chrome.close();
  server.kill();
}
