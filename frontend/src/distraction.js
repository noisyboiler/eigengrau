import { glow } from "@/vessels";

const rand = (a, b) => a + Math.random() * (b - a);
const LIGHTS = ["38,70%,62%", "28,80%,58%", "200,40%,65%", "45,60%,70%", "12,70%,60%"];

// Round 334: a rainy window at night, soft blurred lights beyond it, drops sliding slowly down; nothing flashes
export const distraction = {
  id: "distraction",
  name: "Distraction",
  subtitle: "Background noises to let your mind drift: rain on a window, a café murmur, distant traffic and a fan",
  init(w, h) {
    const lights = Array.from({ length: 14 }, () => ({ x: rand(0, w), y: rand(h * 0.35, h * 0.95), r: rand(30, 110), hue: LIGHTS[Math.floor(rand(0, LIGHTS.length))], ph: rand(0, 6.3), sp: rand(0.03, 0.08), dx: rand(-4, 4) }));
    const drops = Array.from({ length: 70 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(1, 2.6), v: rand(4, 20), hold: rand(0, 4) }));
    return { lights, drops };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#07080c");
    bg.addColorStop(1, "#110f12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const dt = k / 60;
    s.lights.forEach((l) => {
      l.x += l.dx * dt;
      if (l.x < -120) l.x = w + 100; else if (l.x > w + 120) l.x = -100;
      // brightness drifts over 15 to 30 seconds, never a flash
      const a = 0.1 + 0.05 * Math.sin(t * l.sp + l.ph);
      glow(ctx, l.x, l.y, l.r, l.hue, a);
    });
    ctx.globalCompositeOperation = "source-over";
    s.drops.forEach((d) => {
      if (d.hold > 0) d.hold -= dt;
      else { d.y += d.v * dt; if (Math.random() < 0.004) d.hold = rand(0.5, 3); }
      if (d.y > h + 4) { d.y = -4; d.x = rand(0, w); }
      ctx.fillStyle = "rgba(190,200,220,0.16)";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(190,200,220,0.05)";
      ctx.fillRect(d.x - d.r * 0.35, d.y - d.r * 9, d.r * 0.7, d.r * 9);
    });
  },
};
