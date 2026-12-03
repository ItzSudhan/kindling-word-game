// The side panel always on screen while you play: THE TWIST, HOW TO PLAY, SCORING and CONTROLS.
import { CONTROLS, SCORING, STEPS, STRATEGY, TWIST } from './rules-text.js';
import { miniTile, miniWord } from './letter-tiles.js';

export function stepsList(steps = STEPS) {
  return `<ol class="steps">${steps.map(([t, d], i) => `<li><span class="n">${i + 1}</span><span><span class="t">${t}.</span> ${d}</span></li>`).join('')}</ol>`;
}

export function scoringList() {
  return `<dl class="score-rows">${SCORING.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

export function controlsList() {
  return `<dl class="control-rows">${CONTROLS.map(([k, v]) => `<dt><kbd>${k}</kbd></dt><dd>${v}</dd>`).join('')}</dl>`;
}

export function renderRulesPanel(root) {
  root.innerHTML = `
    <div class="twist-box">
      <h3>THE TWIST</h3>
      <p>${TWIST}</p>
      <div class="twist-example" title="M is shared, so M burns"><span class="w">${miniWord('FLAME', 'M')}</span><span>→</span><span class="w">${miniWord('MOIST', 'M')}</span><span>→</span>${miniTile('M', 'ash')}</div>
    </div>
    <div><h3>HOW TO PLAY</h3>${stepsList()}</div>
    <div><h3>SCORING</h3>${scoringList()}</div>
    <div class="goal-box"><h3>THE GOAL</h3>Chain the most words before the alphabet burns down. <span class="strategy">${STRATEGY}</span></div>`;
}
