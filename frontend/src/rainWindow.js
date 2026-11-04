import { glow } from "@/vessels";
import { hyperHue } from "@/hyperColour";

const rand = (a, b) => a + Math.random() * (b - a);
const LIGHTS = ["38,100%,62%", "28,100%,58%", "48,100%,70%", "0,85%,62%", "200,80%,65%", "330,70%,68%", "160,60%,60%"];

const city = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0b0f22");
  sky.addColorStop(0.6, "#161a33");
  sky.addColorStop(1, "#231a2c");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 90; i++) {
    const y = h * (0.35 + Math.pow(Math.random(), 0.7) * 0.6);
    glow(g, rand(0, w), y, rand(10, 46) * Math.max(0.6, w / 1400), LIGHTS[Math.floor(Math.random() * LIGHTS.length)], rand(0.12, 0.35));
  }
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(190,200,220,0.10)";
  g.fillRect(0, 0, w, h);
  return c;
};

const bead = (w, h) => ({ x: rand(0, w), y: rand(0, h), r: rand(1, 3.2) });
const runner = (w, h, y = rand(-h * 0.3, h * 0.6)) => ({ x: rand(0, w), y, r: rand(3, 7), v: 0, wob: rand(0, 6.28), trail: [] });

const drawDrop = (ctx, x, y, r, a = 1, off = 0) => {
  const hue = hyperHue(off);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
  g.addColorStop(0, `hsla(${hue},100%,85%,${0.8 * a})`);
  g.addColorStop(0.5, `hsla(${hue},100%,60%,${0.55 * a})`);
  g.addColorStop(1, `hsla(${(hue + 60) % 360},100%,40%,${0.4 * a})`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fill();
};

export const rainWindow = {
  id: "rainwindow",
  name: "Rain Window",
  subtitle: "Rain trickling down a misty window, soft city lights behind",
  init(w, h) {
    return { bg: city(w, h), beads: Array.from({ length: 260 }, () => bead(w, h)), runners: Array.from({ length: 22 }, () => runner(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(s.bg, 0, 0, w, h);
    ctx.fillStyle = `rgba(170,180,205,${0.12 + 0.04 * Math.sin(t * 0.2)})`;
    ctx.fillRect(0, 0, w, h);
    s.beads.forEach((b, i) => drawDrop(ctx, b.x, b.y, b.r, 0.8, i * 47));
    ctx.lineCap = "round";
    s.runners.forEach((r, i) => {
      r.v = Math.random() < 0.02 * k ? rand(0, 0.4) : Math.min(5, r.v + 0.06 * k);
      r.y += r.v * k;
      r.x += Math.sin(t * 1.5 + r.wob + r.y * 0.02) * 0.25 * k;
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 70) r.trail.shift();
      ctx.strokeStyle = `hsla(${hyperHue(i * 71)},100%,62%,0.45)`;
      ctx.lineWidth = r.r * 0.5;
      ctx.beginPath();
      r.trail.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      drawDrop(ctx, r.x, r.y, r.r, 1, i * 71);
      if (r.y - r.r > h) s.runners[i] = runner(w, h, rand(-80, -10));
    });
    if (Math.random() < 0.3 * k) s.beads[Math.floor(Math.random() * s.beads.length)] = bead(w, h);
  },
};
