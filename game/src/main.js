// KINDLING boots here: load the word list, show HOW TO PLAY, then run rounds. Keys and clicks
// become moves on the game state; after every change the views redraw from that state.
// ?shot=cover|rules|blaze|end&seed=N stages a screenshot scene instead (see shots.js).
// The rules first, then the screens, then the views and effects.
import { loadDictionary, MAX_WORD } from './dictionary.js';
import './word-validator.js';
import { isBurnt } from './burning-alphabet.js';
import './scoring.js';
import './hint-engine.js';
import { createGame, douseFire, PHASE, submitWord, takeHint, tickGame } from './game-state.js';
import { renderHowToPlay } from './how-to-play.js';
import { renderEndScreen } from './end-screen.js';
import { copyText, shareText } from './share-result.js';
import { fireName, todaysFire } from './daily-fire.js';
import { sound } from './sound.js';
import { celebrationFor, showCelebration } from './celebration.js';
import { previewMove } from './move-preview.js';
import { renderHud } from './hud-view.js';
import { renderAlphabet, renderLegend } from './alphabet-view.js';
import { renderEntry, shakeEntry } from './entry-view.js';
import { renderChain } from './chain-view.js';
import { renderMeter } from './meter-view.js';
import { renderFuse } from './fuse-view.js';
import { renderRulesPanel } from './rules-panel.js';
import { createEmbers } from './ember-effects.js';
import { bindClicks, bindKeyboard, renderControlsBar } from './keyboard-input.js';
import { seededRandom } from './seeded-random.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const els = {
  hud: $('hud'),
  rules: $('rules-panel'),
  alphabet: $('alphabet'),
  liveCount: $('live-count'),
  legend: $('alphabet-legend'),
  fuse: $('fuse'),
  entry: $('entry'),
  controls: $('controls-bar'),
  chain: $('chain'),
  chainNote: $('chain-note'),
  meter: $('meter'),
  overlay: $('overlay'),
  celebration: $('celebration'),
  loading: $('loading'),
  status: $('status'),
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
// A fire's number is its seed: ?seed=N opens fire #N, the link a shared result carries. With no
// seed the first round is today's fire, the same for everyone who plays today.
const newFireNumber = () => 1 + Math.floor(Math.random() * 99999);
const askedSeed = Math.floor(Math.abs(Number(params.get('seed'))));
const firstSeed = askedSeed || todaysFire();

const ui = { typing: '', panel: 'rules', best: loadBest(), daily: !askedSeed, copied: null, celebrateTimer: 0 };
let dictionary = null;
let game = null;
let embers = null;

function loadBest() {
  try {
    return Number(localStorage.getItem('kindling.best')) || 0;
  } catch {
    return 0;
  }
}

function loadMuted() {
  try {
    return localStorage.getItem('kindling.muted') === '1';
  } catch {
    return false;
  }
}

function saveMuted(muted) {
  try {
    localStorage.setItem('kindling.muted', muted ? '1' : '0');
  } catch {
    // Storage blocked: the sound setting lasts for this visit only.
  }
}

function saveBest(score) {
  ui.best = Math.max(ui.best, score);
  try {
    localStorage.setItem('kindling.best', String(ui.best));
  } catch {
    // Storage blocked: the best score lives for this visit only.
  }
}

function render({ justBurnt = '', popLast = false } = {}) {
  const preview = game.phase === PHASE.PLAY ? previewMove(game, ui.typing) : null;
  const willBurn = preview && preview.ash.length === 0 ? preview.sparks : '';
  renderHud(els.hud, game, ui.best, sound.muted);
  renderAlphabet(els.alphabet, els.liveCount, game, { typing: ui.typing, willBurn, justBurnt });
  renderEntry(els.entry, game, ui.typing, preview, { popLast });
  renderChain(els.chain, els.chainNote, game, ui.daily);
  renderMeter(els.meter, game);
  renderFuse(els.fuse, game.fuse);
  renderControlsBar(els.controls, game);
  if (ui.panel === 'rules') {
    renderHowToPlay(els.overlay, { midGame: game.chain.length > 1 && game.phase === PHASE.PLAY, best: ui.best, words: dictionary.size, fire: fireName(game.seed, ui.daily), opening: game.chain[0].word });
  } else if (ui.panel === 'end') renderEndScreen(els.overlay, game, ui.best, { copied: ui.copied, daily: ui.daily });
  els.overlay.hidden = ui.panel === null;
  els.status.textContent = game.feedback.text;
}

/** Start fire number `seed`: a fresh one unless the player asked for the same fire again. */
function newRound(seed = newFireNumber()) {
  if (seed !== game.seed) ui.daily = false;
  game = createGame(dictionary, { seed });
  ui.typing = '';
  ui.panel = null;
  ui.copied = null;
  showCelebration(els.celebration, null);
  render();
}

// A player whose system asks for less motion gets no ember bursts (styles.css stills the tiles).
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

function burstAt(letters) {
  if (calm && !shot) return;
  for (const ch of letters) {
    const tile = els.alphabet.querySelector(`[data-letter="${ch}"]`);
    if (!tile) continue;
    const r = tile.getBoundingClientRect();
    embers.burst(r.left + r.width / 2, r.top + r.height / 2);
  }
}

function finishRound() {
  saveBest(game.score);
  sound.out();
  setTimeout(() => {
    ui.panel = 'end';
    render();
  }, 1400);
}

const actions = {
  letter(ch) {
    if (ui.panel === 'end') {
      if (ch === 'C') actions.share();
      else if (ch === 'R') actions.replay();
      return;
    }
    // Typing on the HOW TO PLAY card closes it and starts the word.
    if (ui.panel === 'rules' && game.phase === PHASE.PLAY) ui.panel = null;
    if (ui.panel !== null || game.phase !== PHASE.PLAY) return;
    if (ui.typing.length >= MAX_WORD) {
      game.feedback = { kind: 'bad', text: `Words are ${MAX_WORD} letters at most: press Enter to light it, or Backspace` };
      sound.refuse();
      render();
      return;
    }
    if (isBurnt(game.alphabet, ch)) {
      game.feedback = { kind: 'bad', text: `${ch} is ash: it burnt on word ${game.alphabet.burntAt[ch]} and can't be used again` };
      sound.refuse();
      render();
      shakeEntry(els.entry);
      return;
    }
    ui.typing += ch;
    sound.tap();
    render({ popLast: true });
  },
  erase() {
    if (ui.panel !== null) return;
    ui.typing = ui.typing.slice(0, -1);
    render();
  },
  clear() {
    if (ui.panel === 'rules' && game.phase === PHASE.PLAY) ui.panel = null;
    else if (ui.panel === null) ui.typing = '';
    render();
  },
  submit() {
    if (ui.panel === 'rules') {
      ui.panel = null;
      render();
      return;
    }
    if (ui.panel === 'end') {
      newRound();
      return;
    }
    if (game.phase !== PHASE.PLAY) return;
    const move = submitWord(game, ui.typing);
    if (!move.ok) {
      sound.refuse();
      render();
      shakeEntry(els.entry);
      return;
    }
    ui.typing = '';
    sound.light(game.chain[game.chain.length - 1].word.length);
    sound.burn(move.sparks.length);
    if (move.events.includes('blaze')) sound.blaze();
    else if (move.events.includes('heat-up') || move.events.includes('max-heat')) sound.heat(move.points.heat);
    render({ justBurnt: move.sparks });
    burstAt(move.sparks);
    const cele = celebrationFor({ ...move, word: game.chain[game.chain.length - 1].word });
    if (cele) {
      showCelebration(els.celebration, cele);
      clearTimeout(ui.celebrateTimer);
      ui.celebrateTimer = setTimeout(() => showCelebration(els.celebration, null), 1700);
    }
    if (game.phase === PHASE.OVER) finishRound();
  },
  hint() {
    if (ui.panel !== null || game.phase !== PHASE.PLAY) return;
    const hint = takeHint(game);
    if (hint) sound.hint();
    else sound.refuse();
    render();
    if (game.phase === PHASE.OVER) finishRound();
  },
  rules() {
    if (ui.panel === 'end') return;
    ui.panel = ui.panel === 'rules' ? null : 'rules';
    render();
  },
  douse() {
    if (ui.panel !== null || game.phase !== PHASE.PLAY) return;
    douseFire(game);
    render();
    finishRound();
  },
  start() {
    actions.submit();
  },
  again() {
    newRound();
  },
  replay() {
    if (ui.panel === 'end') newRound(game.seed);
  },
  sound() {
    saveMuted(sound.toggleMute());
    if (!sound.muted) sound.hint();
    render();
  },
  async share() {
    if (ui.panel !== 'end') return;
    const copied = await copyText(shareText(game, location.href, ui.daily));
    if (ui.panel !== 'end') return;
    ui.copied = copied;
    if (copied) sound.hint();
    else sound.refuse();
    render();
  },
};

function loop() {
  let last = performance.now();
  let lastSecond = -1;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (game.phase === PHASE.PLAY && ui.panel === null) {
      tickGame(game, dt);
      if (game.phase === PHASE.OVER) {
        render();
        finishRound();
      } else {
        renderFuse(els.fuse, game.fuse);
        const s = Math.ceil(game.fuse.left);
        if (s !== lastSecond && s <= 5 && s > 0) sound.tap();
        lastSecond = s;
      }
    }
    embers.step(dt);
    embers.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function stage(name) {
  const scene = stageShot(name, dictionary);
  game = scene.game;
  ui.typing = scene.typing;
  ui.panel = scene.panel;
  if (name === 'end') ui.best = 0;
  ui.daily = false;
  render();
  if (scene.celebrate) {
    const cele = celebrationFor({ ...scene.celebrate, word: game.chain[game.chain.length - 1].word });
    showCelebration(els.celebration, cele, { frozen: true });
    embers.warm(4);
    burstAt(scene.celebrate.sparks);
    embers.warm(0.22);
  } else {
    embers.warm(6);
  }
  embers.draw();
  document.body.dataset.ready = 'shot';
}

/** Scale the 1280x800 stage to fit the window, so the layout is the same on every screen. */
function fitStage() {
  const fit = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.documentElement.style.setProperty('--fit', String(fit));
}

async function boot() {
  fitStage();
  window.addEventListener('resize', fitStage);
  embers = createEmbers($('embers'), seededRandom(firstSeed ^ 0x5eed));
  sound.setMuted(loadMuted());
  renderRulesPanel(els.rules);
  renderLegend(els.legend);
  dictionary = await loadDictionary();
  els.loading.hidden = true;
  if (shot) {
    stage(shot);
    return;
  }
  game = createGame(dictionary, { seed: firstSeed });
  render();
  bindKeyboard(actions);
  bindClicks(document.body, actions);
  loop();
  document.body.dataset.ready = 'play';
}

boot().catch((err) => {
  els.loading.hidden = false;
  els.loading.textContent = `KINDLING could not start: ${err.message}`;
  console.error(err);
});
