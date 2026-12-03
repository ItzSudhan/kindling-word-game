// The fuse bar under the alphabet: a cord burning from right to left with a spark at its end.
import { fuseFraction } from './fuse-timer.js';

export function renderFuse(root, fuse) {
  const f = fuseFraction(fuse);
  const pct = (f * 100).toFixed(2);
  const secs = Math.ceil(fuse.left);
  root.innerHTML = `
    <span class="label">FUSE</span>
    <div class="fuse-track"><div class="fuse-fill" style="width:${pct}%"></div><div class="fuse-spark" style="left:${pct}%"></div></div>
    <span class="fuse-time${secs <= 10 ? ' low' : ''}">${secs}s</span>`;
}
