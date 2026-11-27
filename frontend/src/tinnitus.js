import { useEffect } from "react";
import { getAudio } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);
const LEVEL = 0.006;

const tone = (ctx, dest) => {
  const now = ctx.currentTime;
  const dur = rand(9, 22);
  const f0 = rand(3800, 8200);
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(f0, now);
  o.frequency.linearRampToValueAtTime(f0 * rand(0.94, 1.06), now + dur);
  const wob = ctx.createOscillator();
  const wg = ctx.createGain();
  wob.frequency.value = rand(0.1, 0.5);
  wg.gain.value = f0 * 0.002;
  wob.connect(wg).connect(o.frequency);
  const g = ctx.createGain();
  const peak = LEVEL * rand(0.4, 1);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(peak, now + dur * 0.35);
  g.gain.linearRampToValueAtTime(peak * rand(0.3, 0.9), now + dur * 0.7);
  g.gain.linearRampToValueAtTime(0, now + dur);
  o.connect(g).connect(dest);
  o.start(now); wob.start(now);
  o.stop(now + dur + 0.1); wob.stop(now + dur + 0.1);
  window.__tinnitusTones = (window.__tinnitusTones || 0) + 1;
  window.__tinnitusHz = Math.round(f0);
};

const hiss = (ctx, dest) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 6000;
  f.Q.value = 2;
  const sweep = ctx.createOscillator();
  const sg = ctx.createGain();
  sweep.frequency.value = 0.03;
  sg.gain.value = 1800;
  sweep.connect(sg).connect(f.frequency);
  const g = ctx.createGain();
  g.gain.value = LEVEL * 0.5;
  s.connect(f).connect(g).connect(dest);
  s.start(); sweep.start();
  return [s, sweep];
};

export const useTinnitus = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 6);
    bus.connect(out);
    const nodes = hiss(ctx, bus);
    let timer;
    const loop = () => {
      tone(ctx, bus);
      if (Math.random() < 0.35) tone(ctx, bus);
      timer = setTimeout(loop, rand(5000, 13000));
    };
    loop();
    window.__tinnitusOn = true;
    return () => {
      clearTimeout(timer);
      window.__tinnitusOn = false;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { nodes.forEach((n) => n.stop()); bus.disconnect(); }, 2500);
    };
  }, [on]);
};
