import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";
import { ambientDuck } from "@/ambientBeat";

const rand = (a, b) => a + Math.random() * (b - a);
export const hypno = { flashAt: 0, flashes: 0, sleep: false };

const noiseBuf = (ctx, secs, crackle = 0) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = crackle ? (Math.random() < crackle ? Math.random() * 2 - 1 : 0) : Math.random() * 2 - 1;
  return b;
};

const burst = (ctx, dest, { secs, type, freq, q = 0.7, peak, attack = 0.002, sweepTo, delay = 0, crackle = 0 }) => {
  const n = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf(ctx, secs, crackle);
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

const flash = () => { hypno.flashAt = performance.now(); hypno.flashes += 1; };

const boom = (ctx, d, size) => {
  burst(ctx, d, { secs: 0.35 * size, type: "lowpass", freq: 1800, sweepTo: 90, peak: 1, attack: 0.002 });
  burst(ctx, d, { secs: 1.1 * size, type: "lowpass", freq: 120, sweepTo: 40, peak: 0.9, attack: 0.004 });
  burst(ctx, d, { secs: 0.9 * size, type: "bandpass", freq: 500, sweepTo: 150, q: 0.8, peak: 0.25, attack: 0.02, delay: 0.04, crackle: 0.08 });
  flash();
};

const SOUNDS = {
  bang: (ctx, d) => {
    boom(ctx, d, 0.7);
    window.__hypnoBangs = (window.__hypnoBangs || 0) + 1;
  },
  slam: (ctx, d) => {
    burst(ctx, d, { secs: 0.22, type: "lowpass", freq: 180, peak: 0.85, attack: 0.002 });
    burst(ctx, d, { secs: 0.06, type: "bandpass", freq: 1400, q: 1, peak: 0.5, attack: 0.001 });
    [0.09, 0.15, 0.2].forEach((t) => burst(ctx, d, { secs: 0.03, type: "bandpass", freq: rand(2000, 3500), q: 2, peak: 0.12, delay: t }));
    flash();
  },
  explosion: (ctx, d) => boom(ctx, d, 1),
  fuzz: (ctx, d) => burst(ctx, d, { secs: rand(0.8, 2), type: "bandpass", freq: rand(2500, 4500), q: 0.8, peak: 0.25, attack: 0.15, crackle: 0.04 }),
  knock: (ctx, d) => [0, 0.2, 0.4].slice(0, 2 + Math.round(Math.random())).forEach((t) =>
    burst(ctx, d, { secs: 0.1, type: "lowpass", freq: 500, peak: 0.35, delay: t })),
  footsteps: (ctx, d) => [0, 0.55, 1.1, 1.65].forEach((t) => burst(ctx, d, { secs: 0.12, type: "lowpass", freq: 220, peak: 0.18, delay: t })),
};
export const useExplodingHead = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 0;
    comp.ratio.value = 12;
    comp.attack.value = 0.001;
    comp.release.value = 0.1;
    comp.connect(out);
    let timer;
    const loop = () => {
      if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
        SOUNDS[Math.random() < 0.7 ? "explosion" : "bang"](ctx, comp);
        ambientDuck.fn?.();
        window.__headCracks = (window.__headCracks || 0) + 1;
      }
      timer = setTimeout(loop, rand(3000, 12000));
    };
    timer = setTimeout(loop, 2500);
    window.__headOn = true;
    return () => { clearTimeout(timer); window.__headOn = false; setTimeout(() => comp.disconnect(), 2500); };
  }, [on]);
};

const LOUD = ["bang", "slam", "explosion"];
const QUIET = ["fuzz", "knock", "footsteps"];

export const useHypnagogia = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 0;
    comp.ratio.value = 12;
    comp.attack.value = 0.001;
    comp.release.value = 0.1;
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(comp).connect(out);
    let timer;
    const loop = () => {
      if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
        const list = Math.random() < 0.45 ? LOUD : QUIET;
        const name = list[Math.floor(Math.random() * list.length)];
        SOUNDS[name](ctx, bus);
        window.__hypnoNoise = name;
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
