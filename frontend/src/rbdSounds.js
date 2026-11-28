import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

export const rbdEvents = { onJolt: null };

const hit = (ctx, dest, buf, t, { type, freq, q, peak, decay }) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random());
  s.stop(t + decay + 0.05);
};

// a limb slamming the bed: deep thump, mattress body and a bed-frame knock that laptop speakers carry
const thud = (ctx, dest, buf, power) => {
  const t = ctx.currentTime + 0.01;
  hit(ctx, dest, buf, t, { type: "lowpass", freq: 110, q: 0.8, peak: 0.9 * power, decay: 0.35 });
  hit(ctx, dest, buf, t, { type: "bandpass", freq: 320, q: 1.2, peak: 2.0 * power, decay: 0.22 });
  hit(ctx, dest, buf, t + 0.005, { type: "bandpass", freq: 900, q: 1.5, peak: 1.0 * power, decay: 0.08 });
};

export const useRbdThud = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bus = ctx.createGain();
    bus.gain.value = 0.7;
    bus.connect(out);
    rbdEvents.onJolt = (power) => {
      if (audioStop.on || ctx.state !== "running") return;
      thud(ctx, bus, b, power);
      window.__rbdThuds = (window.__rbdThuds || 0) + 1;
    };
    return () => { rbdEvents.onJolt = null; setTimeout(() => bus.disconnect(), 1000); };
  }, [on]);
};
