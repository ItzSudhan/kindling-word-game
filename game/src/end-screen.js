// The results when the fire goes out: final score and title, the numbers of the round, the whole
// chain with its spark letters, and the order the alphabet burnt in. C copies a result to share,
// R replays the same fire, Enter strikes a new one.
import { ALPHABET } from './dictionary.js';
import { gameSummary } from './game-state.js';
import { fireName } from './daily-fire.js';
import { miniTile, miniWord } from './letter-tiles.js';

/**
 * `copied` is null before Copy result is pressed, then whether the copy worked; `daily` says the
 * round was today's fire.
 */
export function renderEndScreen(root, game, best, { copied = null, daily = false } = {}) {
  const s = gameSummary(game);
  const newBest = s.score > 0 && s.score >= best;
  const chain = game.chain.map((link) => `<span class="w">${miniWord(link.word, link.sparks)}</span>`).join('<span class="arrow">›</span>');
  const order = [...ALPHABET]
    .map((ch) => {
      const at = game.alphabet.order.indexOf(ch);
      return `<span class="burn-cell">${miniTile(ch, at >= 0 ? 'spark' : '')}<span class="ord">${at >= 0 ? `#${at + 1} · w${game.alphabet.burntAt[ch]}` : 'alive'}</span></span>`;
    })
    .join('');
  const bestWord = s.best ? `${s.best.word} <small>+${s.best.points.total}</small>` : '—';
  root.innerHTML = `
    <div class="card" role="dialog" aria-label="Results">
      <div class="card-head">
        <span class="logo-word">KINDLING</span>
        <span class="kicker">THE FIRE IS OUT<small>${s.reason}</small></span>
      </div>
      <div class="end-score">
        <span class="big">${s.score}</span>
        <span class="rank">${s.rating.title}${newBest ? ' · NEW BEST' : ''}<small>${s.rating.note} Best: ${Math.max(best, s.score)}</small></span>
      </div>
      <div class="stat-grid">
        <div class="stat-cell"><div class="label">WORDS CHAINED</div><div class="value">${s.words}</div></div>
        <div class="stat-cell"><div class="label">BEST WORD</div><div class="value">${bestWord}</div></div>
        <div class="stat-cell"><div class="label">LONGEST WORD</div><div class="value">${s.longest || '—'} <small>${s.longest.length || ''} letters</small></div></div>
        <div class="stat-cell"><div class="label">CLEAN SPARKS</div><div class="value">${s.clean} <small>of ${s.words} · ${s.blazes} blaze${s.blazes === 1 ? '' : 's'}</small></div></div>
        <div class="stat-cell"><div class="label">TOP HEAT</div><div class="value">×${s.bestHeat}</div></div>
        <div class="stat-cell"><div class="label">LETTERS BURNT</div><div class="value">${s.burnt} <small>/ 26 · vowels left: ${s.vowelsLeft || 'none'}</small></div></div>
      </div>
      <h3 style="margin-top:14px">YOUR CHAIN</h3>
      <div class="end-chain">${chain}</div>
      <h3 style="margin-top:12px">THE ORDER THE ALPHABET BURNT</h3>
      <div class="burn-order">${order}</div>
      <div class="card-foot">
        <span class="note"><b>${fireName(game.seed, daily)}</b>, opened with ${game.chain[0].word}. Share it: a friend's copy has the same opening word and hints.</span>
        <button class="btn${copied === true ? ' done' : ''}" data-action="share"><kbd>C</kbd>${copied === true ? 'Copied!' : copied === false ? 'Copy failed' : 'Copy result'}</button>
        <button class="btn" data-action="replay"><kbd>R</kbd>Same fire</button>
        <button class="btn primary" data-action="again"><kbd>Enter</kbd>New match</button>
      </div>
    </div>`;
}
