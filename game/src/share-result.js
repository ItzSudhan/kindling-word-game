// The result a player can paste to a friend: the fire's number and opening word, the score and
// title, one mark per link (clean spark, flare-up, blaze) and a link that opens the same fire:
// the same seed gives the same opening word and the same hints, so two players can compare chains.
import { gameSummary } from './game-state.js';
import { fireName } from './daily-fire.js';

export const MARKS = { clean: '🟧', flare: '🟥', blaze: '🔥' };
const MARKS_PER_ROW = 10;

/** One mark for a played link: BLAZE beats clean, and anything not clean flared up. */
export function linkMark(points) {
  if (points.blaze) return MARKS.blaze;
  return points.clean ? MARKS.clean : MARKS.flare;
}

/** The page address with only `?seed=` kept, so the link opens fire number `seed`. */
export function fireLink(pageUrl, seed) {
  return `${String(pageUrl).split(/[?#]/)[0]}?seed=${seed}`;
}

export function shareText(game, pageUrl, daily = false) {
  const s = gameSummary(game);
  const marks = game.chain.filter((link) => !link.opening).map((link) => linkMark(link.points));
  const rows = [];
  for (let i = 0; i < marks.length; i += MARKS_PER_ROW) rows.push(marks.slice(i, i + MARKS_PER_ROW).join(''));
  return [
    `KINDLING · ${fireName(game.seed, daily).toLowerCase()} · opened with ${game.chain[0].word}`,
    `${s.score} points · ${s.rating.title} · ${s.words} words · top heat ×${s.bestHeat}`,
    ...(rows.length > 0 ? rows : ['(not a single link)']),
    `${s.live}/26 letters still alive`,
    `Play the same fire: ${fireLink(pageUrl, game.seed)}`,
  ].join('\n');
}

/** Put `text` on the clipboard; resolves true when it got there. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No clipboard API here (an http page, or permission refused): copy from a hidden textarea.
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}
