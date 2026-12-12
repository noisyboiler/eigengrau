import { useEffect } from "react";
import { BEAT_BPM, KICK_STEPS, beatBurst, beatOn, beatSteps, startBeat, stopBeat } from "@/tripHop";

// Round 324: braindance, a secret mode of skittering, glitchy visuals that move with the secret beat.
// Safety: the overall brightness stays nearly steady; slices jump sideways (motion, not flashes) and kicks
// lift the brightness only slightly (3 kicks a bar at 70 BPM = under 1 a second).
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const reduce = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const ROWS = 18;
// Round 327: once the beat is at full volume, colour breaks in gradually (over ~20 s): brighter, more saturated,
// fractured shards. Hues skip the reds (no saturated red flashes); reduced motion keeps the colour softer.
const safeHue = (h) => { const x = ((h % 360) + 360) % 360; return x < 20 || x > 335 ? (x + 40) % 360 : x; };

const steps = () => {
  const s = beatSteps();
  return s !== null && s >= 0 ? s : (performance.now() / 1000) * (BEAT_BPM / 15);
};

export const braindance = {
  id: "braindance",
  name: "braindance",
  subtitle: "Skittering, glitchy patterns that move with the beat",
  init() {
    return {};
  },
  draw(ctx, w, h, t) {
    const gentle = reduce();
    const burst = beatBurst() * (gentle ? 0.5 : 1);
    window.__bdBurst = burst;
    const s = steps();
    const step = Math.floor(s);
    // reduced motion: the pattern re-arranges once a beat instead of every sixteenth, with smaller jumps
    const seed = gentle ? Math.floor(step / 4) : step;
    const inBar = ((step % 16) + 16) % 16;
    const lastKick = Math.max(...KICK_STEPS.filter((k) => k <= inBar));
    const kick = Math.max(0, 1 - (s - (step - inBar + lastKick)) / 1.5);
    const lift = gentle ? kick * 0.04 : kick * 0.1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgb(5,6,11)";
    ctx.fillRect(0, 0, w, h);
    const rh = h / ROWS;
    const jump = gentle ? 0.05 : 0.18;
    for (let r = 0; r < ROWS; r++) {
      const hr = hash(seed * 31 + r);
      const off = hr < 0.38 ? (hash(seed * 7 + r * 3) - 0.5) * w * jump : 0;
      const y = r * rh;
      const hue = safeHue(r * 23 + Math.floor(seed / 4) * 40);
      const sat = 70 + burst * (gentle ? 10 : 28), light = 62 + burst * 6;
      for (let k = 0; k < 34; k++) {
        const x = ((hash(r * 91 + k * 13) * w + off + t * (r % 2 ? 6 : -6)) % w + w) % w;
        const lw = 1 + Math.floor(hash(k * 5 + r) * 3);
        const a = 0.26 + hash(k + r * 7) * 0.26 + lift;
        ctx.fillStyle = k % 5 ? `hsla(${safeHue(hue + burst * k * 9)},${sat}%,${light}%,${a + burst * (gentle ? 0.1 : 0.25)})` : `rgba(235,240,255,${a * 0.8})`;
        ctx.fillRect(x, y + rh * 0.12, lw, rh * (0.4 + hash(k * 3 + r) * 0.45));
      }
    }
    if (burst > 0) {
      // fractured colour: shards that re-arrange once a beat (once a bar with reduced motion), so even bright shards
      // change place at most ~1.2 times a second; the lines keep skittering on the sixteenths at low brightness
      const shardSeed = Math.floor(step / (gentle ? 16 : 4));
      for (let i = 0; i < 30; i++) {
        const x = hash(shardSeed * 3 + i * 11) * w, y = hash(shardSeed * 5 + i * 7) * h, sz = Math.min(w, h) * (0.07 + hash(i * 13) * 0.16);
        ctx.fillStyle = `hsla(${safeHue(i * 47 + shardSeed * 29)},${gentle ? 50 : 90}%,${gentle ? 58 : 62}%,${burst * (gentle ? 0.14 : 0.3)})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + sz, y + sz * (hash(i) - 0.3));
        ctx.lineTo(x + sz * (hash(i * 2) - 0.5), y + sz);
        ctx.closePath();
        ctx.fill();
      }
    }
    const cx = w / 2, cy = h / 2, u = Math.min(w, h) / 22;
    for (let i = 0; i < 26; i++) {
      const gx = Math.floor((hash(seed * 13 + i) - 0.5) * 10), gy = Math.floor((hash(seed * 17 + i * 2) - 0.5) * 6);
      const sz = u * (0.6 + hash(i * 9) * 0.8) * (1 + kick * (gentle ? 0.05 : 0.15));
      ctx.fillStyle = i % 3 ? `rgba(120,255,220,${0.22 + lift})` : `rgba(255,90,200,${0.2 + lift})`;
      ctx.fillRect(cx + gx * u - sz / 2, cy + gy * u - sz / 2, sz, sz * 0.35);
    }
  },
};

// picking braindance turns on the secret beat; it stops again on leaving, if braindance started it
export const useBraindance = (on) => {
  useEffect(() => {
    if (!on) return;
    const mine = !beatOn();
    if (mine) startBeat();
    return () => { if (mine && beatOn()) stopBeat(); };
  }, [on]);
};
