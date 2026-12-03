// A minimal Chrome DevTools Protocol driver (Node 22, standard library only) for the screenshot
// tool and the browser test: it starts serve.ts and a headless Chrome, opens pages, sends keys,
// evaluates expressions, captures JPEGs and collects console errors.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Start serve.ts on `port`; resolves once it listens. */
export async function startServer(repo, port) {
  const proc = spawn(process.execPath, [join(repo, 'serve.ts'), '--port', String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    proc.stdout.on('data', (d) => (String(d).includes('localhost') ? resolve() : null));
    proc.on('exit', (code) => reject(new Error(`serve.ts exited ${code}`)));
  });
  return proc;
}

/** Launch headless Chrome at 1280x800 and connect to its first page. */
export async function launchChrome({ width = 1280, height = 800, port = 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'kindling-chrome-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank',
  ], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 100 && targets === null; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      targets = list.filter((t) => t.type === 'page');
      if (targets.length === 0) targets = null;
    } catch {
      await sleep(100);
    }
  }
  if (targets === null) throw new Error('Chrome did not open its debugging port');
  const page = await connect(targets[0].webSocketDebuggerUrl);
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    page,
    async close() {
      page.close();
      proc.kill();
      await sleep(300);
      rmSync(profile, { recursive: true, force: true });
    },
  };
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const listeners = [];
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(`exception: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
    if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) {
      errors.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
    for (const fn of listeners) fn(msg);
  };
  const page = {
    errors,
    send(method, params = {}) {
      id += 1;
      ws.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
    close() {
      ws.close();
    },
    /** Open `url` and wait until `document.body.dataset.ready` is set. */
    async open(url, timeoutMs = 15000) {
      await page.send('Runtime.enable');
      await page.send('Log.enable');
      await page.send('Page.enable');
      await page.send('Page.navigate', { url });
      const until = Date.now() + timeoutMs;
      while (Date.now() < until) {
        const ready = await page.eval('document.body && document.body.dataset.ready || ""').catch(() => '');
        if (ready) return ready;
        await sleep(100);
      }
      throw new Error(`page never became ready: ${url}`);
    },
    async eval(expression) {
      const res = await page.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text);
      return res.result.value;
    },
    /** Press one key: a letter, or a named key such as Enter, Backspace, Tab, Escape. */
    async key(key, { shift = false } = {}) {
      const named = { Enter: 13, Backspace: 8, Tab: 9, Escape: 27 };
      const code = named[key] ?? key.toUpperCase().charCodeAt(0);
      const text = key === 'Enter' ? '\r' : key.length === 1 ? key : '';
      const base = { key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, modifiers: shift ? 8 : 0 };
      await page.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', text, ...base });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    },
    async type(word) {
      for (const ch of word) await page.key(ch.toLowerCase());
    },
    async jpeg(quality) {
      const res = await page.send('Page.captureScreenshot', { format: 'jpeg', quality, captureBeyondViewport: false });
      return Buffer.from(res.data, 'base64');
    },
  };
  return page;
}

export { sleep };
