// Tiny synthesized sound effects (no files needed) + optional background music.
let ctx = null, master = null, noiseBuf = null, musicEl = null;
let muted = false;

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.55;
  if (musicEl) musicEl.muted = m;
}

export function chime(freq = 880, dur = 1.2, vol = 0.12) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  [1, 2, 3.01].forEach((h, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq * h;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol / (i * 2 + 1), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (i + 1));
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  });
}

export function sparkle() {
  [1318.5, 1568, 1975.5, 2637].forEach((n, i) => setTimeout(() => chime(n, 0.9, 0.05), i * 75));
}

function noise(dur, filterType, freq, vol, attack = 0.005) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur);
}

export const pop = (vol = 0.25) => noise(0.12, 'bandpass', 1800 + Math.random() * 1200, vol);
export const boom = (vol = 0.35) => { noise(1.4, 'lowpass', 420, vol, 0.01); setTimeout(() => noise(0.9, 'highpass', 5000, vol * 0.25, 0.05), 90); };
export const whoosh = (vol = 0.12) => noise(0.6, 'bandpass', 900, vol, 0.2);
export const puff = (vol = 0.08) => noise(0.35, 'lowpass', 900, vol, 0.03);

export function startMusic(src) {
  if (!src || musicEl) return;
  musicEl = new Audio(src);
  musicEl.loop = true; musicEl.volume = 0; musicEl.muted = muted;
  musicEl.play().then(() => {
    const fade = setInterval(() => {
      musicEl.volume = Math.min(0.7, musicEl.volume + 0.03);
      if (musicEl.volume >= 0.7) clearInterval(fade);
    }, 120);
  }).catch(() => {});
}
