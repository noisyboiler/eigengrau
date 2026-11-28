import { hypno } from "@/hypnoSounds";

const rand = (a, b) => a + Math.random() * (b - a);
const MIN_GAP = 1200;
export const BLAST_MS = 650;

export const drawBlast = (ctx, w, h, age, at = { x: 0.5, y: 0.5 }) => {
  const k = 1 - age / BLAST_MS;
  const x = w * at.x, y = h * at.y, R = Math.hypot(w, h);
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  // mostly white, only a faint warm tint (Round 165)
  ctx.fillStyle = `rgba(245,240,232,${0.8 * k})`;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.35 + (1 - k) * 0.5));
  g.addColorStop(0, `rgba(255,255,245,${k})`);
  g.addColorStop(0.35, `rgba(255,250,240,${0.9 * k})`);
  g.addColorStop(0.7, `rgba(250,232,210,${0.6 * k})`);
  g.addColorStop(1, `rgba(200,180,160,${0.4 * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (at.strong) {
    ctx.fillStyle = `rgba(255,252,240,${0.9 * k * k})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
};

export const exploding = {
  id: "exploding",
  name: "Exploding Head Syndrome",
  subtitle: "Total darkness, then an explosion going off inside your head",
  init() {
    return { seen: hypno.flashAt, at: -1e9, blast: null };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (hypno.flashAt > s.seen) {
      s.seen = hypno.flashAt;
      // every TNT blast flashes (strong); other booms would flash about half the time
      if (!hypno.sleep && now - s.at >= MIN_GAP && (hypno.strong || hypno.forced || Math.random() < (window.__headFlashChance ?? 0.5))) {
        s.at = now;
        s.blast = { x: rand(0.3, 0.7), y: rand(0.3, 0.7), strong: hypno.strong };
        window.__headFlashes = (window.__headFlashes || 0) + 1;
      }
    }
    const age = now - s.at;
    if (age < BLAST_MS && s.blast) drawBlast(ctx, w, h, age, s.blast);
    const style = ctx.canvas.style;
    if (s.blast?.strong && age < 900) {
      const a = (1 - age / 900) ** 2;
      style.transform = `translate(${rand(-1, 1) * 50 * a}px, ${rand(-1, 1) * 40 * a}px) scale(1.08)`;
    } else if (style.transform) style.transform = "";
  },
};
