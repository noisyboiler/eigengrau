import { useEffect } from "react";
import { audioStop, getAudio } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);

// one short site-made chirp: a quick sine sweep with a soft envelope
const chirp = (ctx, dest, t, f0, f1, len, peak) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + len * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + len + 0.02);
};

// a few kinds of soft call: trills, falling whistles and two-note songs
export const CALLS = [
  (ctx, d, t) => { const n = 3 + Math.floor(rand(0, 5)); const f = rand(3200, 4400); for (let i = 0; i < n; i++) chirp(ctx, d, t + i * 0.09, f, f * 1.25, 0.06, 0.05); },
  (ctx, d, t) => { const f = rand(2600, 3400); chirp(ctx, d, t, f * 1.3, f * 0.85, 0.35, 0.045); },
  (ctx, d, t) => { const f = rand(2200, 2900); chirp(ctx, d, t, f, f * 1.05, 0.22, 0.04); chirp(ctx, d, t + 0.3, f * 1.33, f * 1.3, 0.25, 0.035); },
  (ctx, d, t) => { const f = rand(4200, 5200); for (let i = 0; i < 2; i++) chirp(ctx, d, t + i * 0.16, f * 0.9, f * 1.15, 0.08, 0.03); },
];

// Round 186: soft site-made birdsong and a faint lap of still water, for the still water mode
export const useBirdSounds = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    const now = ctx.currentTime;
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + 6);
    bus.connect(out);
    const air = ctx.createBiquadFilter();
    air.type = "lowpass";
    air.frequency.value = 7000;
    air.connect(bus);
    const birds = [-0.6, 0.1, 0.7].map((p) => {
      const pan = ctx.createStereoPanner();
      pan.pan.value = p;
      pan.connect(air);
      return pan;
    });
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const water = ctx.createBufferSource();
    water.buffer = buf;
    water.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = "lowpass";
    wf.frequency.value = 380;
    const wg = ctx.createGain();
    wg.gain.value = 0.02;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 0.18;
    lg.gain.value = 0.012;
    lfo.connect(lg).connect(wg.gain);
    water.connect(wf).connect(wg).connect(bus);
    water.start(now);
    lfo.start(now);
    let timer;
    const sing = () => {
      if (!audioStop.on && ctx.state === "running") {
        const bird = birds[Math.floor(Math.random() * birds.length)];
        CALLS[Math.floor(Math.random() * CALLS.length)](ctx, bird, ctx.currentTime + 0.05);
        window.__birdCalls = (window.__birdCalls || 0) + 1;
      }
      timer = setTimeout(sing, rand(900, 3800));
    };
    timer = setTimeout(sing, 2500);
    window.__birdsong = true;
    return () => {
      clearTimeout(timer);
      window.__birdsong = false;
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, 0.15);
      setTimeout(() => { water.stop(); lfo.stop(); bus.disconnect(); }, 1500);
    };
  }, [on]);
};
