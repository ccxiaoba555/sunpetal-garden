// Sunpetal Garden — audio.js
// All sound is synthesised with WebAudio: soft plucks for planting, a noise
// burst for water, chimes for harvest, and a slow pentatonic music loop.
// No audio files, so the game stays offline and self-contained.

let audioCtx = null;
let masterGain = null;
let musicTimer = null;
let musicOn = false;
let muted = false;

function ensureCtx() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}

export function unlockAudio() {
  const ctx = ensureCtx();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0) {
  const ctx = ensureCtx();
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur = 0.3, vol = 0.15) {
  const ctx = ensureCtx();
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
}

export function sfx(name) {
  unlockAudio();
  if (muted) return;
  switch (name) {
    case 'plant': tone(392, 0.25, 'triangle', 0.18); tone(523, 0.2, 'triangle', 0.12, 0.06); break;
    case 'water': noiseBurst(0.35, 0.16); break;
    case 'harvest': tone(659, 0.2, 'sine', 0.2); tone(880, 0.3, 'sine', 0.18, 0.08); break;
    case 'coin': tone(988, 0.12, 'square', 0.08); tone(1319, 0.25, 'square', 0.08, 0.07); break;
    case 'click': tone(700, 0.06, 'triangle', 0.1); break;
    case 'error': tone(160, 0.18, 'sawtooth', 0.08); break;
    case 'day': [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.09)); break;
    default: break;
  }
}

const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
let melodyStep = 0;

export function startMusic() {
  if (musicOn || !ensureCtx()) return;
  musicOn = true;
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = MELODY[melodyStep % MELODY.length];
    melodyStep += 1;
    tone(note, 0.9, 'sine', 0.05);
    if (melodyStep % 4 === 1) tone(note / 2, 1.4, 'sine', 0.04);
  }, 620);
}

export function stopMusic() {
  musicOn = false;
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = null;
}

export function setMuted(value) {
  muted = value;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}
