import { useEffect } from "react";
import { getAudio } from "@/audio";

const chirp = (ctx, dest, at) => {
  const f = 2600 + Math.random() * 1600;
  const notes = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < notes; i++) {
    const t = at + i * (0.09 + Math.random() * 0.05);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f * (0.9 + Math.random() * 0.2), t);
    o.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.3), t + 0.05);
    o.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.035, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.12);
  }
};

export const playDawnBirdsong = (seconds = 9) => {
  const { ctx, out } = getAudio();
  let t = ctx.currentTime + 0.4, count = 0;
  while (t < ctx.currentTime + seconds) {
    chirp(ctx, out, t);
    count++;
    t += 0.35 + Math.random() * 0.9;
  }
  window.__dawnChirps = (window.__dawnChirps || 0) + count;
};

export const DawnGlow = ({ onDone }) => {
  useEffect(() => {
    playDawnBirdsong();
    const t = setTimeout(onDone, 12000);
    return () => clearTimeout(t);
  }, [onDone]);
  return <div className="dawn-glow" data-testid="dawn-glow" aria-hidden="true" />;
};
