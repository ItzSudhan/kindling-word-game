// The HOW TO PLAY screen: the title card a round starts from, and the panel ? reopens. It shows
// the twist with a worked example, the steps, the scoring and the controls.
import { STRATEGY, TAGLINE, TWIST } from './rules-text.js';
import { controlsList, scoringList, stepsList } from './rules-panel.js';
import { miniTile, miniWord } from './letter-tiles.js';

/** `fire` names the round (Daily fire #337) and `opening` its first word. */
export function renderHowToPlay(root, { midGame = false, best = 0, words = 0, fire = '', opening = '' } = {}) {
  root.innerHTML = `
    <div class="card" role="dialog" aria-label="How to play KINDLING">
      <div class="card-head">
        <span class="logo-word">KINDLING</span>
        <span class="kicker">HOW TO PLAY<small>${TAGLINE}</small></span>
      </div>
      <div class="card-cols">
        <div>
          <div class="twist-box"><h3>THE TWIST</h3><p>${TWIST}</p></div>
          <div class="demo">
            <div class="demo-row"><span class="lab">LAST WORD</span>${miniWord('FLAME', 'M')}</div>
            <div class="demo-row"><span class="lab">YOU TYPE</span>${miniWord('MOIST', 'M')}<span style="margin-left:10px">shares <b>M</b>: a clean spark</span></div>
            <div class="demo-row"><span class="lab">THEN</span>${miniTile('M', 'ash')}<span style="margin-left:10px">M is ash. No later word may use an M.</span></div>
            <div class="demo-note">Next you must link to <b>MOIST</b> with O, I, S or T, and whatever you share burns too. <b>${STRATEGY}</b></div>
          </div>
          <h3 style="margin-top:14px">HOW TO PLAY</h3>
          ${stepsList()}
        </div>
        <div>
          <h3>SCORING</h3>
          ${scoringList()}
          <h3 style="margin-top:16px">CONTROLS</h3>
          ${controlsList()}
          <h3 style="margin-top:16px">THE GOAL</h3>
          <div class="demo-note">Chain as many words as you can before the alphabet burns down. Your best score is kept${best > 0 ? `: <b>${best}</b>` : ''}.</div>
          <h3 style="margin-top:16px">TILE KEY</h3>
          <div class="tile-key">
            <span><span class="tile">R<span class="fuel">2</span></span>live</span>
            <span><span class="tile can-spark"><span class="tag">SPARK</span>T<span class="fuel">2</span></span>in last word</span>
            <span><span class="tile will-burn"><span class="tag">BURNS</span>M<span class="fuel">4</span></span>will burn</span>
            <span><span class="tile burnt"><span class="tag">ASH · W2</span>K<span class="fuel">6</span></span>ash</span>
            <span><span class="tile vowel">E<span class="fuel">0</span></span>vowel</span>
          </div>
        </div>
      </div>
      <div class="card-foot">
        <span class="note">${words.toLocaleString('en-US')} English words are in the list. Every guess says why it lit or failed.${fire ? `<br><b>${fire}</b> opens with <b>${opening}</b>${fire.startsWith('Daily') ? ': the same start for everyone today' : ''}.` : ''}</span>
        <span class="note">or just start typing</span>
        <button class="btn primary" data-action="start"><kbd>Enter</kbd>${midGame ? 'Back to the fire' : 'Light the fire'}</button>
      </div>
    </div>`;
}
