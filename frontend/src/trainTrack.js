import { useEffect } from "react";
import { getAudio } from "@/audio";

const noise = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  return b;
};

const white = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const clack = (ctx, dest, buf, t, peak) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 1100 + Math.random() * 300;
  f.Q.value = 1.6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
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
    bus.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 4);
    bus.connect(post);
    const meter = ctx.createAnalyser();
    meter.fftSize = 2048;
    bus.connect(meter);
    const md = new Float32Array(meter.fftSize);
    let peakDb = -120;
    const mid = setInterval(() => {
      meter.getFloatTimeDomainData(md);
      let sum = 0, pk = 0;
      for (const v of md) { sum += v * v; pk = Math.max(pk, Math.abs(v)); }
      const rms = 20 * Math.log10(Math.sqrt(sum / md.length) || 1e-6);
      peakDb = Math.max(peakDb, 20 * Math.log10(pk || 1e-6));
      window.__trainLevel = { rmsDb: Math.round(rms), peakDb: Math.round(peakDb) };
    }, 250);
    const buf = noise(ctx, 3);
    const hit = white(ctx, 2);
    const rumble = ctx.createBufferSource();
    rumble.buffer = buf;
    rumble.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    const rg = ctx.createGain();
    rg.gain.value = 0.35;
    rumble.connect(lp).connect(rg).connect(bus);
    // rail hum in the range laptop speakers can play
    const hum = ctx.createBiquadFilter();
    hum.type = "bandpass";
    hum.frequency.value = 700;
    hum.Q.value = 1.2;
    const hg = ctx.createGain();
    hg.gain.value = 0.08;
    rumble.connect(hum).connect(hg).connect(bus);
    rumble.start();
    const PERIOD = 1.7;
    let next = ctx.currentTime + 0.3;
    const id = setInterval(() => {
      while (next < ctx.currentTime + 0.6) {
        clack(ctx, bus, hit, next, 1.3);
        clack(ctx, bus, hit, next + 0.16, 1.05);
        clack(ctx, bus, hit, next + PERIOD * 0.5, 0.95);
        clack(ctx, bus, hit, next + PERIOD * 0.5 + 0.16, 0.8);
        next += PERIOD + (Math.random() - 0.5) * 0.06;
        window.__trainClacks = (window.__trainClacks || 0) + 1;
      }
    }, 200);
    window.__trainOn = true;
    return () => {
      clearInterval(id);
      clearInterval(mid);
      window.__trainOn = false;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { rumble.stop(); bus.disconnect(); }, 2500);
    };
  }, [on]);
};
