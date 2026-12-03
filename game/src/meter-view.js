// WORDS STILL POSSIBLE: how many everyday words could still link to the last word, with the
// line of how that number has fallen word by word, and which vowels are still alive.
import { isBurnt, VOWELS } from './burning-alphabet.js';
import { formatCount, miniTile } from './letter-tiles.js';

function sparkline(values) {
  const w = 280;
  const h = 54;
  // A single reading draws as a level line until the first letter burns.
  const history = values.length > 1 ? values : [values[0], values[0]];
  const max = Math.max(...history, 1);
  const step = history.length > 1 ? w / (history.length - 1) : w;
  const pts = history.map((v, i) => `${(i * step).toFixed(1)},${(h - 4 - (v / max) * (h - 10)).toFixed(1)}`);
  const area = `0,${h} ${pts.join(' ')} ${((history.length - 1) * step).toFixed(1)},${h}`;
  const dots = pts.map((p) => {
    const [x, y] = p.split(',');
    return `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffd98a"/>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a2a" stop-opacity="0.6"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0.04"/></linearGradient></defs>
    <polygon points="${area}" fill="url(#mg)"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="#ffb23d" stroke-width="2.2"/>
    ${dots.join('')}
  </svg>`;
}

export function renderMeter(root, game) {
  const vowels = [...VOWELS].map((v) => miniTile(v, isBurnt(game.alphabet, v) ? 'ash' : '')).join('');
  const first = game.possibleHistory[0];
  root.innerHTML = `
    <div class="m-label">WORDS STILL POSSIBLE</div>
    <div class="m-value">${formatCount(game.possible)} <small>link to ${game.chain[game.chain.length - 1].word}</small></div>
    ${sparkline(game.possibleHistory)}
    <div class="m-foot"><span>word 1: ${formatCount(first)}</span><span class="vowels">vowels ${vowels}</span></div>`;
}
