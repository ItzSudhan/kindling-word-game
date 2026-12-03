// The big moments, called out over the hearth: BLAZE for a long word, MAX HEAT for a run of
// clean sparks, FLARE-UP when two or more letters burn at once, and the points the word earned.

/** What to shout for a successful move, or null for an ordinary word. */
export function celebrationFor(move) {
  const ev = move.events ?? [];
  const p = move.points;
  if (ev.includes('blaze') && ev.includes('max-heat')) {
    return { title: 'BLAZE!', sub: `${move.word.length}-letter word at MAX HEAT · (${p.length} + ${p.fuel} fuel + ${p.blaze}) × ${p.heat}`, pts: p.total };
  }
  if (ev.includes('blaze')) return { title: 'BLAZE!', sub: `${move.word.length}-letter word · +${p.blaze} blaze bonus · ×${p.heat}`, pts: p.total };
  if (ev.includes('max-heat')) return { title: 'MAX HEAT', sub: `Clean spark streak · every word now scores ×${p.heat}`, pts: p.total };
  if (ev.includes('heat-up') && p.heat >= 3) return { title: `HEAT ×${p.heat}`, sub: 'Clean spark: one letter burnt', pts: p.total };
  if (ev.includes('flare')) return { title: 'FLARE-UP', sub: `${[...move.sparks].join(' + ')} burnt at once · heat back to ×1`, pts: p.total };
  return null;
}

export function showCelebration(root, cele, { frozen = false } = {}) {
  root.classList.toggle('frozen', frozen);
  if (cele === null) {
    root.innerHTML = '';
    return;
  }
  root.innerHTML = `<div class="cele-title">${cele.title}</div><div class="cele-sub">${cele.sub}</div><div class="cele-pts">+${cele.pts}</div>`;
}
