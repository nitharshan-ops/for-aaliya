// Sound design, all synthesized (no audio files needed).
// Everything runs through a soft room reverb and a limiter so nothing is harsh or clips.
let ctx = null, master = null, dry = null, wet = null, noiseBuf = null, musicEl = null;
let muted = true; // site is sound-free: every effect returns early. Set to false to bring sounds back.
const VOL = 1.0;

// Notes of a major pentatonic scale (always sounds sweet, never clashes).
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

function makeReverb(seconds = 2.6, decay = 3) {
  const len = ctx.sampleRate * seconds, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  const conv = ctx.createConvolver(); conv.buffer = buf; return conv;
}

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 8; limiter.ratio.value = 12;
    limiter.attack.value = 0.003; limiter.release.value = 0.25;
    master = ctx.createGain(); master.gain.value = muted ? 0 : VOL;
    master.connect(limiter).connect(ctx.destination);
    dry = ctx.createGain(); dry.connect(master);
    const verb = makeReverb(); wet = ctx.createGain(); wet.gain.value = 0.9;
    wet.connect(verb).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : VOL;
  if (musicEl) musicEl.muted = m;
}

const ready = () => ctx && !muted;
// connect a node to the dry bus and (some of it) to the reverb
function out(node, reverb = 0.35, pan = 0) {
  let n = node;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
  n.connect(dry);
  if (reverb > 0) { const s = ctx.createGain(); s.gain.value = reverb; n.connect(s).connect(wet); }
}

/* ---------- gentle bell / music-box tones ---------- */
function bell(freq, t, { dur = 1.4, vol = 0.12, reverb = 0.45, pan = 0 } = {}) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
  // fundamental + a soft inharmonic partial = glassy music-box tone
  [[1, 'triangle', 1], [2.01, 'sine', 0.22], [4.02, 'sine', 0.06]].forEach(([m, type, a]) => {
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = type; o.frequency.value = freq * m; og.gain.value = a;
    o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05);
  });
  g.connect(lp); out(lp, reverb, pan);
}

export function chime(freq = 880, dur = 1.2, vol = 0.12) {
  if (!ready()) return;
  bell(freq, ctx.currentTime, { dur: Math.max(0.8, dur), vol: vol * 0.9 });
}

// A short twinkling arpeggio. Used when the name changes, cards open, etc.
export function sparkle() {
  if (!ready()) return;
  const t = ctx.currentTime, start = (Math.random() * 3) | 0;
  [0, 2, 4, 5].forEach((step, i) => {
    bell(PENTA[Math.min(PENTA.length - 1, start + step + 2)], t + i * 0.085, { dur: 1.6, vol: 0.07 - i * 0.008, reverb: 0.6, pan: (i - 1.5) * 0.25 });
  });
}

/* ---------- soft "transition" swell (replaces the old hissy whoosh) ---------- */
export function whoosh(vol = 0.1) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.min(0.08, vol * 0.6), t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  [392, 588.5].forEach((f, i) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 1);
    o.detune.value = i ? 6 : -6;
    o.connect(g); o.start(t); o.stop(t + 1.2);
  });
  out(g, 0.7);
}

/* ---------- soft bubble pop (gallery snap, gift shake) ---------- */
export function pop(vol = 0.2) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.08);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.min(0.25, vol * 1.6), t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g); o.start(t); o.stop(t + 0.15);
  out(g, 0.15);
}

/* ---------- candle going out: a tiny magical note (they cascade like twinkles) ---------- */
let puffStep = 0;
export function puff(vol = 0.08) {
  if (!ready()) return;
  const f = PENTA[2 + (puffStep++ % 8)];
  bell(f, ctx.currentTime, { dur: 1.1, vol: Math.min(0.06, vol * 0.7), reverb: 0.55, pan: (Math.random() - 0.5) * 0.8 });
}

/* ---------- firework: deep thump + sharp crack + sparkly crackle tail ---------- */
export function boom(vol = 0.35) {
  if (!ready()) return;
  const t = ctx.currentTime + 0.01, v = Math.min(1, vol * 2.6);
  const pan = (Math.random() - 0.5) * 0.9;

  // 1. the body of the blast: a pitched-down sub thump
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.55);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.9 * v, t + 0.006);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
  o.connect(og); o.start(t); o.stop(t + 1.05);
  out(og, 0.25, pan * 0.5);

  // 2. the "bang": a very short, bright noise transient (no long hiss)
  const n = ctx.createBufferSource(); n.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.55 * v, t + 0.002);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  n.connect(hp).connect(lp).connect(ng); n.start(t, Math.random()); n.stop(t + 0.12);
  out(ng, 0.6, pan);

  // 3. crackle: sparse tiny clicks fading away, like real firework glitter
  const count = 18 + ((Math.random() * 14) | 0);
  for (let i = 0; i < count; i++) {
    const ct = t + 0.25 + Math.pow(Math.random(), 1.4) * 1.3;
    const c = ctx.createBufferSource(); c.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2500 + Math.random() * 4500; bp.Q.value = 1.2;
    const cg = ctx.createGain();
    const cv = 0.14 * v * (1 - (ct - t) / 1.8);
    cg.gain.setValueAtTime(0.0001, ct);
    cg.gain.exponentialRampToValueAtTime(Math.max(0.002, cv), ct + 0.001);
    cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.012 + Math.random() * 0.02);
    c.connect(bp).connect(cg); c.start(ct, Math.random() * 1.5); c.stop(ct + 0.05);
    out(cg, 0.4, pan + (Math.random() - 0.5) * 0.6);
  }
}

/* ---------- magical reveal (gift opening): warm chord swell + sparkles ---------- */
export function reveal() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(4000, t + 1.2);
  [261.63, 329.63, 392, 523.25].forEach((f, i) => {
    [-7, 7].forEach((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      const og = ctx.createGain(); og.gain.value = 0.12 / (i + 1);
      o.connect(og).connect(g); o.start(t); o.stop(t + 3.3);
    });
  });
  g.connect(lp); out(lp, 0.8);
  [5, 6, 7, 8, 9, 10].forEach((k, i) => bell(PENTA[k], t + 0.35 + i * 0.09, { dur: 1.8, vol: 0.05, reverb: 0.7, pan: (i - 2.5) * 0.2 }));
}

// Background song. Independent of the (muted) sound effects.
// Browsers only allow audio after a tap, so if autoplay is blocked we start on the first tap/key.
// It loops forever and pauses while the tab is hidden (phone locked / switched apps).
const MUSIC_VOL = 0.8;
let musicPlaying = false, musicFade = null;
function fadeTo(target, step = 0.04) {
  clearInterval(musicFade);
  musicFade = setInterval(() => {
    const v = musicEl.volume + (target > musicEl.volume ? step : -step);
    musicEl.volume = Math.max(0, Math.min(1, target > musicEl.volume ? Math.min(target, v) : Math.max(target, v)));
    if (Math.abs(musicEl.volume - target) < 0.001) clearInterval(musicFade);
  }, 100);
}
function tryPlay() {
  if (!musicEl || musicPlaying || document.hidden) return;
  musicEl.play().then(() => { musicPlaying = true; fadeTo(MUSIC_VOL); }).catch(() => {});
}
export function startMusic(src) {
  if (!src || musicEl) return;
  musicEl = new Audio(src);
  musicEl.loop = true; musicEl.preload = "auto"; musicEl.volume = 0;
  musicEl.addEventListener("ended", () => { musicEl.currentTime = 0; musicEl.play().catch(() => {}); });
  const onGesture = () => { tryPlay(); if (musicPlaying) ["pointerdown", "keydown", "touchend"].forEach((e) => window.removeEventListener(e, onGesture, true)); };
  ["pointerdown", "keydown", "touchend"].forEach((e) => window.addEventListener(e, onGesture, true));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (musicPlaying) { musicEl.pause(); musicPlaying = false; } }
    else tryPlay();
  });
  tryPlay();
}
