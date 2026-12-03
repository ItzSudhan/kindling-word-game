// The middle of the hearth: the LAST WORD you must link to, YOUR WORD as you type it, a live
// preview of what it would burn and score, and the feedback on the last thing you tried.
import { isBurnt, liveVowels, VOWELS } from './burning-alphabet.js';
import { MAX_WORD } from './dictionary.js';
import { previousWord } from './game-state.js';
import { formatCount, wordTile } from './letter-tiles.js';

const BADGES = { good: 'LIT', bad: 'NO', hint: 'HINT', info: 'FIRE' };

function previewText(preview, game) {
  if (preview === null) {
    return `Type a word that shares a letter with <b>${previousWord(game)}</b>. The shared letters will burn.`;
  }
  const parts = [];
  if (preview.ash.length > 0) parts.push(`<span class="no">${[...preview.ash].join(', ')} ${preview.ash.length === 1 ? 'is' : 'are'} ash</span>`);
  if (preview.sparks.length === 0) parts.push(`<span class="no">no spark yet: share a letter with ${previousWord(game)}</span>`);
  else {
    const kind = preview.points.clean ? `clean spark → heat ×${preview.points.heat}` : 'flare-up → heat resets to ×1';
    parts.push(`sparks on <span class="burns">${[...preview.sparks].join(', ')}</span> → ${preview.sparks.length === 1 ? 'it burns' : 'they burn'} · ${kind} · <span class="pts">+${preview.points.total}</span>`);
    const vowels = [...preview.sparks].filter((ch) => VOWELS.includes(ch));
    if (vowels.length > 0) {
      const left = liveVowels(game.alphabet).length - vowels.length;
      parts.push(`<span class="no">⚠ burns vowel ${vowels.join(', ')}: ${left} left</span>`);
    }
  }
  if (preview.word.length >= 3) {
    if (preview.used) parts.push('<span class="no">already in the chain</span>');
    else parts.push(preview.inList ? '<span class="ok">✓ in the word list</span>' : '<span class="no">not in the word list</span>');
  }
  if (preview.after !== null) parts.push(`<b>${formatCount(preview.after)}</b> words would still be possible`);
  return parts.join(' · ');
}

export function renderEntry(root, game, typing, preview, { popLast = false } = {}) {
  const prev = previousWord(game);
  const lastTiles = [...prev]
    .map((ch) => {
      if (isBurnt(game.alphabet, ch)) return wordTile(ch, 'dead');
      return wordTile(ch, preview && preview.sparks.includes(ch) ? 'spark-on' : 'live-link');
    })
    .join('');
  const typed = [...typing]
    .map((ch, i) => {
      const pop = popLast && i === typing.length - 1 ? ' pop' : '';
      if (isBurnt(game.alphabet, ch)) return wordTile(ch, `dead${pop}`);
      return wordTile(ch, (prev.includes(ch) ? 'spark-on' : '') + pop);
    })
    .join('');
  const slots = typing.length < MAX_WORD ? '<span class="caret"></span>' : '';
  const fb = game.feedback;
  const fit = (n) => (n >= 9 ? ' long' : '');
  root.innerHTML = `
    <div class="row"><div class="row-label"><strong>LAST WORD</strong>link to it</div><div class="word-tiles${fit(prev.length)}">${lastTiles}</div></div>
    <div class="row"><div class="row-label"><strong>YOUR WORD</strong>type it</div><div class="word-tiles${fit(typing.length + 1)}" id="typed">${typed}${slots}</div></div>
    <div class="preview">${previewText(preview, game)}</div>
    <div class="feedback ${fb.kind}" id="feedback"><span class="badge">${BADGES[fb.kind] ?? 'FIRE'}</span><span>${fb.text}</span></div>`;
}

/** Shake the typed word after a refused guess. */
export function shakeEntry(root) {
  const el = root.querySelector('#typed');
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}
