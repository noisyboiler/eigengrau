import { useEffect } from "react";
import { getAudio } from "@/audio";

const noise = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  return b;
};

const clack = (ctx, dest, buf, t, peak) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 260 + Math.random() * 60;
  f.Q.value = 3;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random());
  s.stop(t + 0.25);
};

export const useTrainTrack = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, post } = getAudio();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 6);
    bus.connect(post);
    const buf = noise(ctx, 3);
    const rumble = ctx.createBufferSource();
    rumble.buffer = buf;
    rumble.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 180;
    const rg = ctx.createGain();
    rg.gain.value = 0.05;
    rumble.connect(lp).connect(rg).connect(bus);
    rumble.start();
    const PERIOD = 1.7;
    let next = ctx.currentTime + 0.3;
    const id = setInterval(() => {
      while (next < ctx.currentTime + 0.6) {
        clack(ctx, bus, buf, next, 0.05);
        clack(ctx, bus, buf, next + 0.16, 0.04);
        clack(ctx, bus, buf, next + PERIOD * 0.5, 0.035);
        clack(ctx, bus, buf, next + PERIOD * 0.5 + 0.16, 0.03);
        next += PERIOD + (Math.random() - 0.5) * 0.06;
        window.__trainClacks = (window.__trainClacks || 0) + 1;
      }
    }, 200);
    window.__trainOn = true;
    return () => {
      clearInterval(id);
      window.__trainOn = false;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { rumble.stop(); bus.disconnect(); }, 2500);
    };
  }, [on]);
};
