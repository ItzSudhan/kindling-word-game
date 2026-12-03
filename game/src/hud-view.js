// The top bar: the KINDLING logo, the sound switch and the round's numbers, each labelled in plain
// words.
import { liveCount } from './burning-alphabet.js';
import { nextWordNumber } from './game-state.js';
import { TAGLINE } from './rules-text.js';
import { MAX_HEAT } from './scoring.js';
import { flameIcon } from './letter-tiles.js';

/** A speaker, with sound waves when the sound is on and a cross when it is off. */
function speakerIcon(muted) {
  const waves = muted
    ? '<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    : '<path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>${waves}</svg>`;
}

export function renderHud(root, game, best, muted = false) {
  const flames = Array.from({ length: MAX_HEAT }, (_, i) => flameIcon(i < game.heat)).join('');
  root.innerHTML = `
    <div class="logo"><span class="logo-word">KINDLING</span><span class="logo-tag">${TAGLINE}</span>
      <button class="sound-btn${muted ? ' off' : ''}" data-action="sound" aria-label="Sound ${muted ? 'off' : 'on'}: click to turn it ${muted ? 'on' : 'off'}">${speakerIcon(muted)}<small>SOUND</small></button></div>
    <div class="stat"><div class="label">WORD</div><div class="value">${nextWordNumber(game)}</div></div>
    <div class="stat score"><div class="label">SCORE</div><div class="value">${game.score}</div></div>
    <div class="stat heat"><div class="label">HEAT</div><div class="value">×${game.heat}<span class="heat-flames">${flames}</span></div></div>
    <div class="stat"><div class="label">LETTERS ALIVE</div><div class="value">${liveCount(game.alphabet)}<small style="font-size:16px;color:var(--muted)">/26</small></div></div>
    <div class="stat"><div class="label">HINTS</div><div class="value">${game.hintsLeft}</div></div>
    <div class="stat"><div class="label">BEST</div><div class="value">${Math.max(best, game.score)}</div></div>`;
}
