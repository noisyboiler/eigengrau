import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);

const grain = (ctx, dest, { at, secs, type, freq, q, peak }) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = b;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + secs * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, at + secs);
  s.connect(f).connect(g).connect(dest);
  s.start(at);
  s.stop(at + secs + 0.02);
};

const scratch = (ctx, dest) => {
  const strokes = 5 + Math.floor(Math.random() * 8);
  const rate = rand(0.07, 0.12);
  const freq = rand(1800, 3200);
  for (let i = 0; i < strokes; i++) {
    grain(ctx, dest, { at: ctx.currentTime + i * rate + rand(0, 0.02), secs: rate * rand(0.6, 0.9), type: "bandpass", freq: freq * rand(0.85, 1.15), q: 1.4, peak: rand(0.05, 0.09) });
  }
};

const rustle = (ctx, dest) => {
  const n = ctx.currentTime;
  const len = rand(1, 2.5);
  for (let i = 0; i < 4; i++) {
    grain(ctx, dest, { at: n + rand(0, len * 0.6), secs: rand(0.4, len), type: "bandpass", freq: rand(500, 1400), q: 0.6, peak: rand(0.03, 0.06) });
  }
};

export const usePruritus = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createStereoPanner();
    bus.connect(out);
    let timer;
    const loop = () => {
      if (!audioStop.on && ctx.state === "running") {
        bus.pan.setValueAtTime(rand(-0.7, 0.7), ctx.currentTime);
        const name = Math.random() < 0.6 ? "scratch" : "rustle";
        (name === "scratch" ? scratch : rustle)(ctx, bus);
        window.__pruritusSound = name;
        window.__pruritusCount = (window.__pruritusCount || 0) + 1;
      }
      timer = setTimeout(loop, rand(1500, 5000));
    };
    timer = setTimeout(loop, 800);
    return () => { clearTimeout(timer); setTimeout(() => bus.disconnect(), 3000); };
  }, [on]);
};
