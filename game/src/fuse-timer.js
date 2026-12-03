// The FUSE: time to find the next word. It refills on every word that catches; if it burns down
// to nothing, the fire goes out and the round ends. It never runs while a panel is open.

export const FUSE_SECONDS = 60;

export function createFuse(seconds = FUSE_SECONDS) {
  return { total: seconds, left: seconds };
}

/** Burn `dt` seconds off the fuse; true once it has run out. */
export function burnFuse(fuse, dt) {
  fuse.left = Math.max(0, fuse.left - dt);
  return fuse.left === 0;
}

export function refillFuse(fuse) {
  fuse.left = fuse.total;
}

export function fuseFraction(fuse) {
  return fuse.total === 0 ? 0 : fuse.left / fuse.total;
}
