// Today's fire. Opened with no ?seed= in the address, KINDLING's first round is the fire numbered
// by the date (UTC): everyone who plays on the same day starts on the same word, with the same
// hints, and can compare scores. Every match after it is a random fire; R replays either one.

const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST_DAY = Date.UTC(2026, 0, 1);

/** The number of the fire for the day holding `now` (1 on 1 January 2026). */
export function todaysFire(now = Date.now()) {
  return Math.max(1, 1 + Math.floor((now - FIRST_DAY) / DAY_MS));
}

/** How a fire is named on screen and in a shared result. */
export function fireName(seed, daily) {
  return daily ? `Daily fire #${seed}` : `Fire #${seed}`;
}
