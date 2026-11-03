import { getAudio } from "@/audio";

const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
const CHORDS = [[130.81, 196, 329.63], [110, 164.81, 261.63], [87.31, 130.81, 220], [98, 146.83, 246.94]];
const LENGTH = 120;
let playing = null;

const tone = (ctx, dest, f, at, dur, peak, type = "sine") => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.08, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(dest);
  o.start(at);
  o.stop(at + dur + 0.05);
};

export const startLullaby = () => {
  if (playing) return;
  const { ctx, out } = getAudio();
  const bus = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1800;
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 6);
  bus.gain.setValueAtTime(0.05, ctx.currentTime + LENGTH - 8);
  bus.gain.linearRampToValueAtTime(0, ctx.currentTime + LENGTH);
  bus.connect(lp).connect(out);
  const beat = 0.75;
  const t0 = ctx.currentTime + 0.1;
  const steps = Math.floor(LENGTH / beat);
  let note = 4;
  for (let i = 0; i < steps; i++) {
    const at = t0 + i * beat;
    if (i % 8 === 0) CHORDS[(i / 8) % CHORDS.length].forEach((f) => tone(ctx, bus, f, at, beat * 8, 0.25, "triangle"));
    if (Math.random() < 0.7) {
      note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(Math.random() * 5) - 2));
      tone(ctx, bus, SCALE[note], at, 2.2, 0.35);
    }
  }
  playing = setTimeout(() => { bus.disconnect(); playing = null; window.__lullabyOn = false; }, LENGTH * 1000 + 500);
  window.__lullabyOn = true;
  window.__lullabies = (window.__lullabies || 0) + 1;
};
