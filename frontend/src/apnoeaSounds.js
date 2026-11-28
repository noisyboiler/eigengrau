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

// waking with a desperate gasp: a quick catch in the throat, two fast frantic gulps of air, then short panting breaths
const gasp = (ctx, dest, buf) => {
  const t = ctx.currentTime + 0.03;
  const snort = ctx.createGain();
  snort.connect(dest);
  const rate = rand(34, 44);
  const curve = Float32Array.from({ length: 48 }, (_, i) => 0.5 + 0.5 * Math.sin((i / 47) * 0.16 * rate * Math.PI * 2));
  snort.gain.setValueCurveAtTime(curve, t, 0.16);
  layer(ctx, snort, buf, t, { type: "lowpass", from: 520, to: 340, q: 2, env: [[0.015, 0.45], [0.1, 0.3], [0.15, 0]] });
  const i0 = t + 0.07;
  const len = rand(0.26, 0.36);
  layer(ctx, dest, buf, i0, { type: "bandpass", from: 1100, to: 3200, q: 1.2, env: [[0.025, 0.6], [len * 0.75, 0.5], [len, 0]] });
  layer(ctx, dest, buf, i0, { type: "bandpass", from: 3000, to: 4800, q: 2.5, env: [[0.03, 0.2], [len * 0.75, 0.16], [len, 0]] });
  // second, still more frantic gulp right after the first
  const i1 = i0 + len + rand(0.05, 0.1);
  const l1 = rand(0.2, 0.28);
  layer(ctx, dest, buf, i1, { type: "bandpass", from: 1500, to: 3600, q: 1.3, env: [[0.02, 0.5], [l1 * 0.7, 0.42], [l1, 0]] });
  layer(ctx, dest, buf, i1, { type: "bandpass", from: 3400, to: 5000, q: 2.5, env: [[0.025, 0.16], [l1 * 0.7, 0.12], [l1, 0]] });
  // short shaky panting out and in
  let p = i1 + l1 + rand(0.15, 0.25);
  for (let k = 0; k < 3; k++) {
    const ol = rand(0.28, 0.4), il = rand(0.18, 0.26);
    layer(ctx, dest, buf, p, { type: "bandpass", from: 1500, to: 700, q: 0.9, env: [[0.04, 0.2 - k * 0.04], [ol * 0.5, 0.12 - k * 0.025], [ol, 0]] });
    p += ol + 0.06;
    if (k < 2) layer(ctx, dest, buf, p, { type: "bandpass", from: 1200, to: 2600, q: 1.1, env: [[0.03, 0.18 - k * 0.04], [il * 0.7, 0.12 - k * 0.03], [il, 0]] });
    p += il + 0.08;
  }
  setTimeout(() => snort.disconnect(), 5000);
};

// one soft, quiet woman's snore: a light, higher fluttering inhale through the nose and soft palate, then a gentle breath out
const snore = (ctx, dest, buf, t) => {
  const rattle = ctx.createGain();
  rattle.connect(dest);
  const rate = rand(42, 54);
  const curve = Float32Array.from({ length: 160 }, (_, i) => 0.62 + 0.38 * Math.abs(Math.sin((i / 159) * 1.2 * rate * Math.PI)));
  rattle.gain.setValueCurveAtTime(curve, t, 1.2);
  layer(ctx, rattle, buf, t, { type: "bandpass", from: 480, to: 620, q: 2.2, env: [[0.45, 0.11], [0.95, 0.095], [1.2, 0]] });
  layer(ctx, rattle, buf, t, { type: "bandpass", from: 1150, to: 1400, q: 2.5, env: [[0.45, 0.04], [0.95, 0.032], [1.2, 0]] });
  layer(ctx, dest, buf, t + 1.4, { type: "bandpass", from: 1100, to: 650, q: 0.8, env: [[0.35, 0.04], [1.0, 0.024], [1.4, 0]] });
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
