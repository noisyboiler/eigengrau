import { getAudio } from "@/audio";

const blip = (ctx, dest, f0, f1, dur, type = "sine", peak = 0.12, at = ctx.currentTime) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(dest);
  o.start(at);
  o.stop(at + dur + 0.05);
};

const SOUNDS = {
  ping: (c, d) => { blip(c, d, 1568, 1560, 1.2, "sine", 0.16); blip(c, d, 3136, 3130, 0.5, "sine", 0.04); },
  boop: (c, d) => blip(c, d, 420, 180, 0.25, "sine", 0.18),
  chirp: (c, d) => blip(c, d, 900, 2600, 0.18, "triangle", 0.1),
  zap: (c, d) => blip(c, d, 1800, 120, 0.3, "sawtooth", 0.05),
  bubble: (c, d) => { blip(c, d, 300, 900, 0.12, "sine", 0.14); blip(c, d, 500, 1300, 0.1, "sine", 0.1, c.currentTime + 0.09); },
  sparkle: (c, d) => [2093, 2637, 3136].forEach((f, i) => blip(c, d, f, f, 0.35, "sine", 0.06, c.currentTime + i * 0.06)),
  wobble: (c, d) => blip(c, d, 220, 660, 0.4, "square", 0.04),
};
const OTHERS = Object.keys(SOUNDS).filter((k) => k !== "ping");

export const playEatSound = () => {
  const { ctx, out } = getAudio();
  const name = Math.random() < 0.5 ? "ping" : OTHERS[Math.floor(Math.random() * OTHERS.length)];
  SOUNDS[name](ctx, out);
  window.__eatSounds = [...(window.__eatSounds || []), name].slice(-50);
  return name;
};
