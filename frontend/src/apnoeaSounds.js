import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);

const breath = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < d.length; i++) { lp += 0.6 * ((Math.random() * 2 - 1) - lp); d[i] = lp; }
  return b;
};

// one noise layer through a moving filter with a gain envelope [time, level] pairs
const layer = (ctx, dest, buf, t0, { type, from, to, q, env }) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  const end = env[env.length - 1][0];
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + end);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  env.forEach(([tt, v]) => g.gain.linearRampToValueAtTime(v, t0 + tt));
  s.connect(f).connect(g).connect(dest);
  s.start(t0, Math.random() * 0.5);
  s.stop(t0 + end + 0.05);
};

// waking with a sudden gasp: a snorting catch in the throat, a sharp rushing inhale, then a shaky exhale
const gasp = (ctx, dest, buf) => {
  const t = ctx.currentTime + 0.05;
  const len = rand(0.55, 0.9);
  const snort = ctx.createGain();
  snort.connect(dest);
  // throat flutter as a gain curve (no oscillator): 24-34 rattles per second
  const rate = rand(24, 34);
  const curve = Float32Array.from({ length: 64 }, (_, i) => 0.5 + 0.5 * Math.sin((i / 63) * 0.3 * rate * Math.PI * 2));
  snort.gain.setValueCurveAtTime(curve, t, 0.3);
  layer(ctx, snort, buf, t, { type: "lowpass", from: 420, to: 260, q: 2, env: [[0.03, 0.5], [0.18, 0.35], [0.26, 0]] });
  const i0 = t + 0.12;
  layer(ctx, dest, buf, i0, { type: "bandpass", from: 900, to: 2600, q: 1.1, env: [[0.06, 0.55], [len * 0.7, 0.42], [len, 0]] });
  layer(ctx, dest, buf, i0, { type: "bandpass", from: 2800, to: 4200, q: 2.5, env: [[0.08, 0.16], [len * 0.7, 0.12], [len, 0]] });
  const e0 = i0 + len + rand(0.35, 0.8);
  const el = rand(1.1, 1.8);
  layer(ctx, dest, buf, e0, { type: "bandpass", from: 1400, to: 600, q: 0.8, env: [[0.12, 0.22], [el * 0.5, 0.12], [el, 0]] });
  setTimeout(() => snort.disconnect(), 5000);
};

// one faint snore: rattling throat inhale, then a softer breath out
const snore = (ctx, dest, buf, t) => {
  const rattle = ctx.createGain();
  rattle.connect(dest);
  const rate = rand(28, 40);
  const curve = Float32Array.from({ length: 128 }, (_, i) => 0.35 + 0.65 * Math.abs(Math.sin((i / 127) * 1.3 * rate * Math.PI)));
  rattle.gain.setValueCurveAtTime(curve, t, 1.3);
  layer(ctx, rattle, buf, t, { type: "lowpass", from: 260, to: 380, q: 3, env: [[0.4, 0.16], [1.0, 0.14], [1.3, 0]] });
  layer(ctx, rattle, buf, t, { type: "bandpass", from: 600, to: 850, q: 2, env: [[0.4, 0.06], [1.0, 0.05], [1.3, 0]] });
  layer(ctx, dest, buf, t + 1.5, { type: "bandpass", from: 900, to: 500, q: 0.8, env: [[0.3, 0.05], [1.0, 0.03], [1.5, 0]] });
  setTimeout(() => rattle.disconnect(), 6000);
};

export const useApnoea = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const buf = breath(ctx, 3);
    const bus = ctx.createGain();
    bus.gain.value = 0.7;
    bus.connect(out);
    let timer;
    const sp = () => window.__apnoeaSpeed || 1;
    const live = () => !audioStop.on && ctx.state === "running";
    // a few snores, then breathing stops (tense silence), then the gasp
    const cycle = () => {
      let n = 3 + Math.floor(Math.random() * 4);
      const breathe = () => {
        if (n-- > 0) {
          if (live()) { snore(ctx, bus, buf, ctx.currentTime + 0.05); window.__apnoeaSnores = (window.__apnoeaSnores || 0) + 1; }
          timer = setTimeout(breathe, rand(3800, 4800) / sp());
          return;
        }
        window.__apnoeaPhase = "silence";
        timer = setTimeout(() => {
          if (live()) { gasp(ctx, bus, buf); window.__apnoeaGasps = (window.__apnoeaGasps || 0) + 1; }
          window.__apnoeaPhase = "gasp";
          timer = setTimeout(cycle, rand(4000, 7000) / sp());
        }, rand(6000, 14000) / sp());
      };
      window.__apnoeaPhase = "snoring";
      breathe();
    };
    timer = setTimeout(cycle, 1500 / sp());
    return () => { clearTimeout(timer); setTimeout(() => bus.disconnect(), 5000); };
  }, [on]);
};
