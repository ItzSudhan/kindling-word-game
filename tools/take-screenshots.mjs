// Takes the entry's screenshots: for each scene in shots.json, opens game/index.html?<query> in
// headless Chrome at 1280x800 and saves a JPEG under screenshots/, as large as fits in 256 KiB.
//   node tools/take-screenshots.mjs
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, sleep, startServer } from './cdp.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const MAX_BYTES = 256 * 1024;
const PORT = 8123;

const outDir = join(repo, 'screenshots');
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) rmSync(join(outDir, f));

const server = await startServer(repo, PORT);
const chrome = await launchChrome();
try {
  for (const shot of shots) {
    await chrome.page.open(`http://localhost:${PORT}/index.html${shot.query}`);
    await sleep(400);
    let quality = 92;
    let jpeg = await chrome.page.jpeg(quality);
    while (jpeg.length > MAX_BYTES && quality > 40) {
      quality -= 4;
      jpeg = await chrome.page.jpeg(quality);
    }
    writeFileSync(join(outDir, shot.name), jpeg);
    console.log(`${shot.name}: ${(jpeg.length / 1024).toFixed(1)} KiB at quality ${quality}`);
    // Any panel whose content spills past its box, so clipped text never ships unnoticed.
    const spills = await chrome.page.eval(`[...document.querySelectorAll('#hud, .panel, #controls-bar, .card, #fuse')]
      .filter((el) => el.offsetParent !== null || el.classList.contains('card'))
      .map((el) => ({ id: el.id || el.className, dy: el.scrollHeight - el.clientHeight, dx: el.scrollWidth - el.clientWidth }))
      .filter((s) => s.dy > 1 || s.dx > 1)`);
    for (const s of spills) console.log(`  overflow in ${s.id}: ${s.dx}px wide, ${s.dy}px tall`);
  }
  if (chrome.page.errors.length > 0) {
    console.error('console errors:\n  ' + chrome.page.errors.join('\n  '));
    process.exitCode = 1;
  }
} finally {
  await chrome.close();
  server.kill();
}
