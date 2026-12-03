// Keyboard and mouse: letters type, Enter lights the word, Backspace and Esc erase, Tab asks for
// a hint, ? opens HOW TO PLAY, Shift+Enter douses the fire. Clicking a tile types its letter and
// clicking a button runs its action.

export function bindKeyboard(actions) {
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === 'Enter' && e.shiftKey) actions.douse();
    else if (k === 'Enter') actions.submit();
    else if (k === 'Backspace') actions.erase();
    else if (k === 'Escape') actions.clear();
    else if (k === 'Tab') actions.hint();
    else if (k === '?' || k === '/') actions.rules();
    else if (/^[a-zA-Z]$/.test(k)) actions.letter(k.toUpperCase());
    else return;
    e.preventDefault();
  });
}

/** Clicks anywhere under `root` on a [data-letter] tile or a [data-action] button. */
export function bindClicks(root, actions) {
  root.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target === null) return;
    const tile = target.closest('[data-letter]');
    if (tile) {
      actions.letter(tile.getAttribute('data-letter'));
      return;
    }
    const button = target.closest('[data-action]');
    if (button) actions[button.getAttribute('data-action')]?.();
  });
}

/**
 * The CONTROLS bar under the hearth: the keys of a turn, labelled, each one a button too, so a
 * round can be played with the mouse alone (click tiles to type, ⌫ to erase a letter).
 */
export function renderControlsBar(root, game) {
  root.innerHTML = `
    <span class="controls-label">CONTROLS<small>type A–Z</small></span>
    <button class="btn primary" data-action="submit"><kbd>Enter</kbd>light it</button>
    <button class="btn" data-action="erase" aria-label="Backspace: erase a letter"><kbd>⌫</kbd>erase</button>
    <button class="btn" data-action="hint"><kbd>Tab</kbd>hint · ${game.hintsLeft}</button>
    <button class="btn" data-action="rules"><kbd>?</kbd>rules</button>
    <button class="btn" data-action="douse"><kbd>⇧ Enter</kbd>douse</button>`;
}
