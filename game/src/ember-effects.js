// Embers on a canvas behind the hearth: a slow drift of sparks rising all game, and a burst of
// them from every tile that burns.

export function createEmbers(canvas, random) {
  const ctx = canvas.getContext('2d');
  const parts = [];
  let w = 0;
  let h = 0;
  let spawnClock = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ambient() {
    parts.push({
      x: random() * w,
      y: h + 10,
      vx: (random() - 0.5) * 14,
      vy: -(22 + random() * 40),
      life: 0,
      max: 7 + random() * 7,
      size: 1.2 + random() * 2.4,
      hue: 18 + random() * 25,
      sway: random() * 6.28,
    });
  }

  /** A burst of `n` sparks from the point (x, y). */
  function burst(x, y, n = 34) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const s = 60 + random() * 220;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: 0, max: 0.7 + random() * 0.9, size: 1.6 + random() * 3, hue: 15 + random() * 35, sway: 0, hot: true });
    }
  }

  function step(dt) {
    spawnClock += dt;
    while (spawnClock > 0.09) {
      spawnClock -= 0.09;
      ambient();
    }
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max) {
        parts.splice(i, 1);
        continue;
      }
      p.sway += dt * 1.7;
      p.x += (p.vx + Math.sin(p.sway) * 10) * dt;
      p.y += p.vy * dt;
      if (p.hot) {
        p.vx *= 1 - 2.2 * dt;
        p.vy = p.vy * (1 - 1.8 * dt) - 40 * dt;
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      const t = p.life / p.max;
      const alpha = (p.hot ? 1 : Math.min(1, p.life * 2)) * (1 - t);
      const r = p.size * (p.hot ? 1.6 - t : 1);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      g.addColorStop(0, `hsla(${p.hue + 20}, 100%, 75%, ${alpha})`);
      g.addColorStop(0.35, `hsla(${p.hue}, 100%, 55%, ${alpha * 0.6})`);
      g.addColorStop(1, `hsla(${p.hue}, 100%, 40%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Run the embers forward `seconds` in fixed steps (used to settle a screenshot). */
  function warm(seconds) {
    for (let t = 0; t < seconds; t += 1 / 30) step(1 / 30);
  }

  resize();
  window.addEventListener('resize', resize);
  return { burst, step, draw, warm, resize };
}
