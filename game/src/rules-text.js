// The words that explain KINDLING, shared by the side panel and the HOW TO PLAY screen, so the
// rules a player reads are the same everywhere.

export const TAGLINE = 'the word game where the alphabet burns';

export const TWIST =
  'Every word must share a letter with the word before it, and every shared letter <strong>BURNS</strong> out of the alphabet for good.';

export const STEPS = [
  ['Type a word', '3 to 10 <b>live</b> letters.'],
  ['Make it spark', 'Share a letter with the <b>last word</b>.'],
  ['Shared letters burn', 'They turn to <b>ash</b>, never usable again.'],
  ['Keep the fire alive', 'It dies when no word can link, or the <b>60 s fuse</b> runs out.'],
];

export const SCORING = [
  ['Length', '3→3 · 5→6 · 7→13 · 10→30'],
  ['Fuel', '+ flame number of burnt letters'],
  ['Heat ×1–5', '<b>clean spark</b> +1 · <b>flare-up</b> → ×1'],
  ['Blaze', '7+ letters: +10'],
];

export const CONTROLS = [
  ['A–Z', 'type, or click a tile'],
  ['Enter', 'light the word'],
  ['Bksp · Esc', 'erase · clear'],
  ['Tab', 'hint (3 a game)'],
  ['?', 'how to play'],
  ['Shift+Enter', 'douse: end and bank'],
];

export const STRATEGY = 'Link on rare consonants, keep your vowels alive.';
