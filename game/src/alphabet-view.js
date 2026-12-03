// The hearth: all 26 letters as tiles. Live letters are parchment, letters of the last word that
// could spark are ringed in flame, letters your typed word would burn glow, burnt letters are ash
// marked with the word that burnt them.
import { alphabetTiles, liveCount } from './burning-alphabet.js';
import { FUEL } from './scoring.js';

export function renderAlphabet(root, countEl, game, { typing = '', willBurn = '', justBurnt = '' } = {}) {
  const last = game.chain[game.chain.length - 1].word;
  root.innerHTML = alphabetTiles(game.alphabet)
    .map((t) => {
      const classes = ['tile'];
      let tag = '';
      if (t.vowel) classes.push('vowel');
      if (t.burnt) {
        classes.push('burnt');
        tag = `ASH · W${t.burntAt}`;
        if (justBurnt.includes(t.letter)) classes.push('just-burnt');
      } else if (willBurn.includes(t.letter)) {
        classes.push('will-burn');
        tag = 'BURNS';
      } else if (last.includes(t.letter)) {
        classes.push('can-spark');
        tag = 'SPARK';
      }
      if (!t.burnt && typing.includes(t.letter)) classes.push('typed');
      return `<div class="${classes.join(' ')}" data-letter="${t.letter}" role="button" aria-label="${t.letter}${t.burnt ? ' burnt' : ''}"><span class="tag">${tag}</span>${t.letter}<span class="fuel">${FUEL[t.letter]}</span></div>`;
    })
    .join('');
  countEl.innerHTML = `<strong>${liveCount(game.alphabet)}</strong> of 26 letters alive`;
}

export function renderLegend(root) {
  root.innerHTML = `
    <span class="key"><span class="swatch live"></span>live</span>
    <span class="key"><span class="swatch can-spark"></span>can spark</span>
    <span class="key"><span class="swatch burn"></span>will burn</span>
    <span class="key"><span class="swatch ash"></span>ash</span>
    <span class="key"><span class="swatch vowel"></span>vowel</span>
    <span class="key"><span class="fuel-key">4</span>fuel</span>`;
}
