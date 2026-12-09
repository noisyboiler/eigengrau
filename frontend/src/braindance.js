import { useEffect } from "react";
import { BEAT_BPM, KICK_STEPS, beatOn, beatSteps, startBeat, stopBeat } from "@/tripHop";

// Round 324: braindance, a secret mode of skittering, glitchy visuals that move with the secret beat.
// Safety: the overall brightness stays nearly steady; slices jump sideways (motion, not flashes) and kicks
// lift the brightness only slightly (3 kicks a bar at 70 BPM = under 1 a second).
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const reduce = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const ROWS = 18;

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
      const hue = (r * 23 + Math.floor(seed / 4) * 40) % 360;
      for (let k = 0; k < 34; k++) {
        const x = ((hash(r * 91 + k * 13) * w + off + t * (r % 2 ? 6 : -6)) % w + w) % w;
        const lw = 1 + Math.floor(hash(k * 5 + r) * 3);
        const a = 0.26 + hash(k + r * 7) * 0.26 + lift;
        ctx.fillStyle = k % 5 ? `hsla(${hue},70%,62%,${a})` : `rgba(235,240,255,${a * 0.8})`;
        ctx.fillRect(x, y + rh * 0.12, lw, rh * (0.4 + hash(k * 3 + r) * 0.45));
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
