// KINDLING's sounds, all made in code with WebAudio: a wooden tap per letter, a rising chime when
// a word lights (longer words climb higher), a crackle when letters burn, a dull thud for a
// refused word, and a falling sigh when the fire goes out. Silent until the first key or click.

let ctx = null;
let master = null;
let muted = false;

function audio() {
  if (muted) return null;
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', gain = 0.5, slide = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(start, dur, { gain = 0.4, freq = 1800, q = 0.8 } = {}) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.08 ? 1 : 0.25);
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export const sound = {
  tap() {
    tone(620 + Math.random() * 60, 0, 0.06, { type: 'triangle', gain: 0.18 });
  },
  light(length) {
    for (let i = 0; i < Math.min(length, SCALE.length); i += 1) tone(SCALE[i], i * 0.055, 0.35, { type: 'triangle', gain: 0.22 });
  },
  burn(count) {
    noise(0.05, 0.5 + count * 0.15, { gain: 0.5, freq: 1400 });
    noise(0.1, 0.35, { gain: 0.25, freq: 3200, q: 1.5 });
    tone(160, 0.05, 0.4, { type: 'sawtooth', gain: 0.08, slide: -90 });
  },
  heat(level) {
    tone(523.25 * Math.pow(1.122, level), 0.3, 0.25, { type: 'square', gain: 0.07 });
    tone(523.25 * Math.pow(1.122, level + 2), 0.38, 0.3, { type: 'square', gain: 0.07 });
  },
  blaze() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => tone(f, 0.25 + i * 0.07, 0.6, { type: 'sawtooth', gain: 0.08 }));
    noise(0.2, 1.0, { gain: 0.35, freq: 900 });
  },
  refuse() {
    tone(140, 0, 0.22, { type: 'square', gain: 0.14, slide: -40 });
    tone(110, 0.08, 0.25, { type: 'square', gain: 0.12, slide: -30 });
  },
  hint() {
    tone(880, 0, 0.2, { type: 'sine', gain: 0.2 });
    tone(1174.66, 0.1, 0.3, { type: 'sine', gain: 0.18 });
  },
  out() {
    [523.25, 440, 349.23, 261.63].forEach((f, i) => tone(f, i * 0.18, 0.5, { type: 'triangle', gain: 0.2 }));
    noise(0, 1.2, { gain: 0.2, freq: 500 });
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  setMuted(value) {
    muted = Boolean(value);
  },
  get muted() {
    return muted;
  },
};
