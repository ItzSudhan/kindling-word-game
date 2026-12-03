// The word list: game/assets/words.txt, a few long lines of words by tier and length, built by
// tools/build-dictionary.swift. "core" words are everyday English (used for hints and for the
// "words still possible" count); "extra" words are older dictionary words, accepted when typed.
// Words are kept in upper case, each with a 26-bit mask of the letters it uses, so the rules can
// ask "does this word touch a burnt letter?" with one AND.

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const MIN_WORD = 3;
export const MAX_WORD = 10;

/** The 26-bit mask of the letters in `word` (A is bit 0). */
export function letterMask(word) {
  let mask = 0;
  for (let i = 0; i < word.length; i += 1) {
    const code = word.charCodeAt(i) - 65;
    if (code >= 0 && code < 26) mask |= 1 << code;
  }
  return mask;
}

/** The letters of a mask, in alphabet order. */
export function maskLetters(mask) {
  let out = '';
  for (let i = 0; i < 26; i += 1) if (mask & (1 << i)) out += ALPHABET[i];
  return out;
}

/** Build the dictionary from the text of words.txt. */
export function parseWordList(text) {
  const core = [];
  const all = new Set();
  const common = new Set();
  for (const line of text.toUpperCase().split('\n')) {
    if (line === '' || line.startsWith('#')) continue;
    const parts = line.split(' ');
    const tier = parts[0];
    for (let i = 2; i < parts.length; i += 1) {
      const word = parts[i];
      if (word === '') continue;
      all.add(word);
      if (tier === 'CORE' || tier === 'COMMON') core.push(word);
      if (tier === 'COMMON') common.add(word);
    }
  }
  const coreMasks = new Uint32Array(core.length);
  for (let i = 0; i < core.length; i += 1) coreMasks[i] = letterMask(core[i]);
  const coreSet = new Set(core);
  return {
    core,
    coreMasks,
    size: all.size,
    commonSize: common.size,
    /** Is `word` an everyday word a hint may suggest? */
    isCommon(word) {
      return common.has(word.toUpperCase());
    },
    /** Is `word` (any case) in the list? */
    has(word) {
      return all.has(word.toUpperCase());
    },
    /** Is `word` an everyday (core) word? */
    isCore(word) {
      return coreSet.has(word.toUpperCase());
    },
  };
}

/** Fetch words.txt from beside the page and parse it. */
export async function loadDictionary(url = './assets/words.txt') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`word list ${url}: HTTP ${response.status}`);
  return parseWordList(await response.text());
}
