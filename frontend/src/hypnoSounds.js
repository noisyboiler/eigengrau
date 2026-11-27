import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);
export const hypno = { flashAt: 0, flashes: 0, sleep: false };

const noiseBuf = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const burst = (ctx, dest, { secs, type, freq, q = 1, peak, attack = 0.01, sweepTo }) => {
  const n = ctx.currentTime;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf(ctx, secs);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, n);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, n + secs);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, n);
  g.gain.exponentialRampToValueAtTime(peak, n + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, n + secs);
  s.connect(f).connect(g).connect(dest);
  s.start(n);
  s.stop(n + secs + 0.05);
};

const tone = (ctx, dest, { type, from, to, secs, peak }) => {
  const n = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, n);
  o.frequency.exponentialRampToValueAtTime(to, n + secs);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, n);
  g.gain.exponentialRampToValueAtTime(peak, n + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, n + secs);
  o.connect(g).connect(dest);
  o.start(n);
  o.stop(n + secs + 0.05);
};

const NOISES = {
  whisper: (ctx, d) => burst(ctx, d, { secs: rand(0.8, 1.6), type: "bandpass", freq: rand(1800, 3200), q: 4, peak: 0.05, attack: 0.3 }),
  knock: (ctx, d) => [0, 0.18, 0.36].slice(0, 2 + Math.round(Math.random())).forEach((t) =>
    setTimeout(() => burst(ctx, d, { secs: 0.12, type: "lowpass", freq: 600, peak: 0.12 }), t * 1000)),
  creak: (ctx, d) => tone(ctx, d, { type: "sawtooth", from: rand(90, 140), to: rand(160, 240), secs: rand(0.8, 1.5), peak: 0.018 }),
  name: (ctx, d) => [520, 410].forEach((f, i) => setTimeout(() => tone(ctx, d, { type: "triangle", from: f, to: f * 0.92, secs: 0.28, peak: 0.03 }), i * 320)),
  buzz: (ctx, d) => tone(ctx, d, { type: "square", from: 60, to: 58, secs: rand(0.5, 1), peak: 0.012 }),
  rush: (ctx, d) => burst(ctx, d, { secs: rand(1.2, 2.2), type: "bandpass", freq: 400, sweepTo: 3000, q: 1.2, peak: 0.06, attack: 0.6 }),
};
const NAMES = Object.keys(NOISES);

const bang = (ctx, d) => {
  burst(ctx, d, { secs: 0.5, type: "lowpass", freq: 900, sweepTo: 120, peak: 0.28, attack: 0.004 });
  tone(ctx, d, { type: "sine", from: 120, to: 40, secs: 0.6, peak: 0.22 });
  hypno.flashAt = performance.now();
  hypno.flashes += 1;
  window.__hypnoBangs = (window.__hypnoBangs || 0) + 1;
};

export const useHypnagogia = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.ratio.value = 6;
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(comp).connect(out);
    let timer;
    const loop = () => {
      if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
        if (Math.random() < 0.28) bang(ctx, bus);
        else {
          const name = NAMES[Math.floor(Math.random() * NAMES.length)];
          NOISES[name](ctx, bus);
          window.__hypnoNoise = name;
        }
      }
      timer = setTimeout(loop, rand(2500, 9000));
    };
    timer = setTimeout(loop, 1500);
    window.__hypnoOn = true;
    return () => {
      clearTimeout(timer);
      window.__hypnoOn = false;
      setTimeout(() => { bus.disconnect(); comp.disconnect(); }, 2500);
    };
  }, [on]);
};
