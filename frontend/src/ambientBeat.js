import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

const BPM = 92;
const FADE_IN = 40;
const CHORDS = [[146.83, 220, 277.18, 329.63], [130.81, 196, 246.94, 329.63], [110, 164.81, 220, 261.63], [123.47, 185, 233.08, 293.66]];
const BELLS = [587.33, 659.25, 739.99, 880, 987.77, 1108.73];

const noise = (ctx) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const kick = (ctx, dest, t) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.7, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + 0.55);
};

const tick = (ctx, dest, buf, t, amp) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 6000 + Math.random() * 3000;
  f.Q.value = 2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(amp, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  s.connect(f).connect(g).connect(dest);
  s.start(t);
  s.stop(t + 0.08);
};

const pad = (ctx, dest, freqs, t, dur) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.11, t + dur * 0.4);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  g.connect(dest);
  freqs.forEach((f) => [-7, 7].forEach((det) => {
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = f;
    o.detune.value = det;
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.1);
  }));
};

const bell = (ctx, dest, f, t) => {
  const car = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const mg = ctx.createGain();
  const g = ctx.createGain();
  car.frequency.value = f;
  mod.frequency.value = f * 3.5;
  mg.gain.setValueAtTime(f * 1.2, t);
  mg.gain.exponentialRampToValueAtTime(1, t + 1.2);
  mod.connect(mg).connect(car.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
  car.connect(g).connect(dest);
  [car, mod].forEach((o) => { o.start(t); o.stop(t + 2.3); });
};

const start = () => {
  const { ctx, out } = getAudio();
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(0.16, ctx.currentTime + FADE_IN * (window.__ambientScale || 1));
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 2600;
  const delay = ctx.createDelay(2);
  delay.delayTime.value = (60 / BPM) * 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.42;
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(warm);
  warm.connect(bus).connect(out);
  const buf = noise(ctx);
  const step = 60 / BPM / 4;
  let n = 0;
  let next = ctx.currentTime + 0.1;
  const loop = () => {
    while (next < ctx.currentTime + 0.2) {
      const s = n % 16, bar = Math.floor(n / 16);
      if (s === 0 || s === 10 || (s === 7 && Math.random() < 0.3)) kick(ctx, warm, next);
      if (s % 2 === 1 && Math.random() < 0.75) tick(ctx, warm, buf, next, s % 4 === 3 ? 0.12 : 0.05);
      if (s === 0 && bar % 2 === 0) pad(ctx, warm, CHORDS[(bar / 2) % CHORDS.length], next, step * 32);
      if (Math.random() < 0.12) {
        const b = ctx.createGain();
        b.connect(warm);
        b.connect(delay);
        bell(ctx, b, BELLS[Math.floor(Math.random() * BELLS.length)], next);
        setTimeout(() => b.disconnect(), 3000);
      }
      next += step;
      n++;
    }
  };
  const id = setInterval(loop, 50);
  loop();
  window.__ambientOn = true;
  return () => {
    clearInterval(id);
    window.__ambientOn = false;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => bus.disconnect(), 2000);
  };
};

export const useAmbientBeat = (enabled, delayMs = 60000) => {
  const [due, setDue] = useState(false);
  useEffect(() => {
    const ms = window.__ambientDelay ?? delayMs;
    window.__ambientStartsAt = Date.now() + ms;
    const t = setTimeout(() => setDue(true), ms);
    return () => clearTimeout(t);
  }, [delayMs]);
  useEffect(() => {
    if (!due || !enabled) return;
    let stop;
    const { ctx } = getAudio();
    const begin = () => {
      if (ctx.state !== "running") {
        ctx.addEventListener("statechange", begin, { once: true });
        return;
      }
      stop = start();
    };
    begin();
    return () => {
      ctx.removeEventListener("statechange", begin);
      stop?.();
    };
  }, [due, enabled]);
};
