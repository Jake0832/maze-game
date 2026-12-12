// Tiny Web Audio synth: footsteps, pickups, traps, wisps, gate fanfare.
// No audio files, no network. Created lazily on first user gesture.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, gain = 0.08, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const amp = ctx.createGain(); amp.gain.value = gain;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  step() { noiseBurst(0.05, 0.025); },
  bump() { tone(90, 0.09, 'triangle', 0.10, 60); },
  key() { tone(880, 0.14, 'triangle', 0.14); tone(1318, 0.22, 'triangle', 0.14, null, 0.09); },
  oil() { tone(520, 0.18, 'sine', 0.12, 780); },
  shard() { tone(1568, 0.12, 'sine', 0.10); tone(2093, 0.16, 'sine', 0.08, null, 0.06); },
  chalk() { noiseBurst(0.08, 0.05); tone(340, 0.06, 'triangle', 0.05); },
  trap() { tone(220, 0.25, 'sawtooth', 0.10, 110); noiseBurst(0.15, 0.09); },
  wisp() { tone(1180, 0.35, 'sine', 0.12, 420); },
  locked() { tone(196, 0.16, 'square', 0.07); tone(196, 0.16, 'square', 0.07, null, 0.18); },
  dash() { noiseBurst(0.16, 0.06); tone(400, 0.16, 'sine', 0.05, 900); },
  gate() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.13)); },
  fanfare() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.45, 'triangle', 0.15, null, i * 0.15)); },
  click() { tone(660, 0.06, 'triangle', 0.08); },
};
