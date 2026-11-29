import { muteHooks } from "@/audio";

// Round 181: a gentle, site-made wake-up tune (warm electric-piano chords, soft bass, sparse melody),
// played on its own audio context because waking freezes the main one
const BEAT = 60 / 72;
const CHORDS = [
  { bass: 73.42, notes: [146.83, 185, 220, 277.18, 329.63] },
  { bass: 61.74, notes: [123.47, 146.83, 185, 220, 277.18] },
  { bass: 49, notes: [98, 123.47, 146.83, 185, 220] },
  { bass: 55, notes: [110, 146.83, 164.81, 196, 246.94] },
];
const MELODY = [587.33, 659.25, 739.99, 880, 987.77];
const LEVEL = 0.85;

let tune = null;

const keys = (ctx, dest, f, t, peak, len) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  g.connect(dest);
  [[1, 1], [2, 0.12], [3.01, 0.03]].forEach(([m, a]) => {
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.frequency.value = f * m;
    og.gain.value = a;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + len + 0.05);
  });
};

// a soft held pad under the keys so the tune never drops away between chords
const pad = (ctx, dest, notes, t, len) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.03, t + len * 0.3);
  g.gain.linearRampToValueAtTime(0.03, t + len * 0.75);
  g.gain.linearRampToValueAtTime(0, t + len * 1.05);
  g.connect(dest);
  notes.slice(0, 4).forEach((f, i) => {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.detune.value = i % 2 ? 4 : -4;
    o.connect(g);
    o.start(t);
    o.stop(t + len * 1.05 + 0.05);
  });
};

export const startWakeTune = () => {
  stopWakeTune();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.ratio.value = 20;
  const mute = ctx.createGain();
  mute.gain.value = window.__muted ? 0 : 1;
  const master = ctx.createGain();
  const now = ctx.currentTime;
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(LEVEL, now + 8);
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 2400;
  // slow tremolo, like an old electric piano
  const trem = ctx.createGain();
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = 4.2;
  lfoG.gain.value = 0.12;
  lfo.connect(lfoG).connect(trem.gain);
  lfo.start(now);
  trem.connect(warm).connect(master).connect(limiter).connect(mute).connect(ctx.destination);
  let next = now + 0.4;
  let bar = 0;
  const loop = () => {
    while (next < ctx.currentTime + 1) {
      const c = CHORDS[Math.floor(bar / 2) % CHORDS.length];
      if (bar % 2 === 0) {
        c.notes.forEach((f, i) => keys(ctx, trem, f, next + i * 0.045, 0.05, BEAT * 7));
        keys(ctx, trem, c.bass, next, 0.16, BEAT * 6);
        pad(ctx, warm, c.notes, next, BEAT * 8);
      } else {
        [1, 2.5].forEach((b) => keys(ctx, trem, c.notes[1 + Math.floor(Math.random() * 3)], next + b * BEAT, 0.03, BEAT * 3));
      }
      if (Math.random() < 0.6) keys(ctx, trem, MELODY[Math.floor(Math.random() * MELODY.length)], next + BEAT * (1 + Math.floor(Math.random() * 3)), 0.025, BEAT * 4);
      next += BEAT * 4;
      bar++;
    }
  };
  loop();
  const id = setInterval(loop, 300);
  const onMute = (on) => mute.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.05);
  muteHooks.add(onMute);
  tune = { ctx, id, onMute };
  window.__wakeTune = true;
};

export const stopWakeTune = () => {
  if (!tune) return;
  clearInterval(tune.id);
  muteHooks.delete(tune.onMute);
  tune.ctx.close().catch(() => {});
  tune = null;
  window.__wakeTune = false;
};
