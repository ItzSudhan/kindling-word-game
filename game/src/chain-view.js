// THE CHAIN: every word played so far, newest at the bottom, its burnt spark letters lit, with
// the points it scored and whether it was a clean spark or a flare-up.
import { miniWord } from './letter-tiles.js';

const MAX_ROWS = 9;

/** `daily` marks the round as today's fire on its opening row. */
export function renderChain(root, noteEl, game, daily = false) {
  const links = game.chain;
  const shown = links.slice(-(game.phase === 'play' ? MAX_ROWS - 1 : MAX_ROWS));
  const hidden = links.length - shown.length;
  const rows = shown.map((link, i) => {
    const latest = i === shown.length - 1 ? ' latest' : '';
    const long = link.word.length >= 8 ? ' long' : '';
    let info;
    if (link.opening) info = `<span class="pts">start</span>${daily ? 'daily fire' : 'fire'} #${game.seed}`;
    else {
      const kind = link.points.clean ? `<span class="clean">clean</span>` : `<span class="flare">flare</span>`;
      const burnt = long ? '' : ` · burnt ${[...link.sparks].join('')}`;
      info = `<span class="pts">+${link.points.total}</span>${kind}${burnt}`;
    }
    return `<li class="chain-row${latest}${long}"><span class="num">${link.number}</span><span class="letters">${miniWord(link.word, link.sparks)}</span><span class="info">${info}</span></li>`;
  });
  if (hidden > 0) rows.unshift(`<li class="chain-more">… ${hidden} earlier word${hidden === 1 ? '' : 's'}</li>`);
  if (links.length < 4) {
    rows.unshift(`<li class="chain-tip"><b>Your chain grows here.</b> Each word links to the one above it; its lit letters are the ones that burnt. Clean sparks (one letter) build heat.</li>`);
  }
  if (game.phase === 'play') {
    const last = links[links.length - 1];
    rows.push(`<li class="chain-row next"><span class="num">${last.number + 1}</span><span class="next-text">next: share a letter with <b>${last.word}</b></span><span class="info"></span></li>`);
  }
  root.innerHTML = rows.join('');
  noteEl.innerHTML = `<strong>${links.length}</strong> word${links.length === 1 ? '' : 's'} linked`;
}
