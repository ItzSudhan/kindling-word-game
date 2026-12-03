// The top bar: the KINDLING logo and the round's numbers, each labelled in plain words.
import { liveCount } from './burning-alphabet.js';
import { nextWordNumber } from './game-state.js';
import { TAGLINE } from './rules-text.js';
import { MAX_HEAT } from './scoring.js';
import { flameIcon } from './letter-tiles.js';

export function renderHud(root, game, best) {
  const flames = Array.from({ length: MAX_HEAT }, (_, i) => flameIcon(i < game.heat)).join('');
  root.innerHTML = `
    <div class="logo"><span class="logo-word">KINDLING</span><span class="logo-tag">${TAGLINE}</span></div>
    <div class="stat"><div class="label">WORD</div><div class="value">${nextWordNumber(game)}</div></div>
    <div class="stat score"><div class="label">SCORE</div><div class="value">${game.score}</div></div>
    <div class="stat heat"><div class="label">HEAT</div><div class="value">×${game.heat}<span class="heat-flames">${flames}</span></div></div>
    <div class="stat"><div class="label">LETTERS ALIVE</div><div class="value">${liveCount(game.alphabet)}<small style="font-size:16px;color:var(--muted)">/26</small></div></div>
    <div class="stat"><div class="label">HINTS</div><div class="value">${game.hintsLeft}</div></div>
    <div class="stat"><div class="label">BEST</div><div class="value">${Math.max(best, game.score)}</div></div>`;
}
