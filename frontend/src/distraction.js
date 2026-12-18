import { glow } from "@/vessels";
import { store } from "@/distractionSounds";

const rand = (a, b) => a + Math.random() * (b - a);
const LIGHTS = ["38,70%,62%", "28,80%,58%", "200,40%,65%", "45,60%,70%", "12,70%,60%"];
// Round 353: how far the scene leans to the shore or the fire: 0 at the original 100% level, full at 200%
const lean = (v) => Math.max(0, Math.min(1, (v - 50) / 50));

const shore = (ctx, w, h, t, a, s) => {
  if (a < 0.01) return;
  ctx.globalAlpha = a;
  const hz = h * 0.56;
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#05070d"); sky.addColorStop(1, "#141a26");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, hz);
  const sea = ctx.createLinearGradient(0, hz, 0, h);
  sea.addColorStop(0, "#0d1320"); sea.addColorStop(0.75, "#090c14"); sea.addColorStop(1, "#16130f");
  ctx.fillStyle = sea; ctx.fillRect(0, hz, w, h - hz);
  // a soft moonlit haze along the horizon
  ctx.fillStyle = "rgba(170,185,210,0.07)"; ctx.fillRect(0, hz - 1, w, 2);
  glow(ctx, w * 0.5, hz, w * 0.4, "220,30%,70%", 0.06);
  // a faint path of light on the water
  for (let i = 0; i < 40; i++) {
    const y = hz + ((i * 37 + t * 6) % (h * 0.32));
    const k = (y - hz) / (h * 0.32);
    ctx.fillStyle = `rgba(200,210,230,${0.13 * (1 - k)})`;
    ctx.fillRect(w * 0.5 - (20 + k * 120) * (0.6 + 0.4 * Math.sin(i * 1.7 + t * 0.3)), y, (40 + k * 240) * 0.5, 1);
  }
  // slow rolling crests, each one sliding up the sand and drawing back
  s.crests.forEach((c) => {
    const p = ((t + c.ph) % c.per) / c.per;
    const y = h * (0.7 + 0.22 * Math.sin(p * Math.PI));
    const op = 0.24 * Math.sin(p * Math.PI);
    ctx.strokeStyle = `rgba(210,220,235,${op})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.01 + c.ph) * 6);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
};

const fire = (ctx, w, h, t, a, s, dt) => {
  if (a < 0.01) return;
  ctx.globalAlpha = a;
  ctx.fillStyle = "#0c0705"; ctx.fillRect(0, 0, w, h);
  // a slow, smooth flicker: small and well under 3 changes a second
  const f = 1 + 0.06 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 2.1 + 1) + 0.03 * Math.sin(t * 0.7 + 2);
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, w * 0.5, h * 1.02, Math.max(w, h) * 0.62 * f, "24,85%,45%", 0.42 * a);
  glow(ctx, w * 0.5, h * 0.98, Math.max(w, h) * 0.3 * f, "34,90%,55%", 0.3 * a);
  s.embers.forEach((e) => {
    e.y -= e.v * dt; e.x += Math.sin(t * 0.8 + e.ph) * 0.3;
    if (e.y < h * 0.35) { e.y = h + 4; e.x = w * 0.5 + rand(-w * 0.22, w * 0.22); }
    const k = (e.y - h * 0.35) / (h * 0.65);
    glow(ctx, e.x, e.y, 3 + e.r, "30,95%,60%", 0.35 * k * a);
  });
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
};

// Round 334: a rainy window at night, soft blurred lights beyond it, drops sliding slowly down; nothing flashes
export const distraction = {
  id: "distraction",
  name: "Distraction",
  subtitle: "Background noises to let your mind drift: rain on a window, a café murmur, distant traffic and a fan",
  init(w, h) {
    const lights = Array.from({ length: 14 }, () => ({ x: rand(0, w), y: rand(h * 0.35, h * 0.95), r: rand(30, 110), hue: LIGHTS[Math.floor(rand(0, LIGHTS.length))], ph: rand(0, 6.3), sp: rand(0.03, 0.08), dx: rand(-4, 4) }));
    const drops = Array.from({ length: 70 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(1, 2.6), v: rand(4, 20), hold: rand(0, 4) }));
    const crests = Array.from({ length: 4 }, (_, i) => ({ per: rand(8, 12), ph: i * 2.7 }));
    const embers = Array.from({ length: 26 }, () => ({ x: w * 0.5 + rand(-w * 0.22, w * 0.22), y: rand(h * 0.4, h), v: rand(8, 22), r: rand(0, 2), ph: rand(0, 6.3) }));
    return { lights, drops, crests, embers, sea: 0, fire: 0 };
  },
  draw(ctx, w, h, t, s, p, k) {
    const dt = k / 60;
    // follow the mix slowly (about 4 seconds to settle), so slider moves never jump the picture
    const ease = 1 - Math.exp(-dt / 1.5);
    s.sea += (lean(store.mix.waves) - s.sea) * ease;
    s.fire += (lean(store.mix.fire) - s.fire) * ease;
    window.__distractionScene = { sea: s.sea, fire: s.fire };
    const away = Math.max(s.sea, s.fire);
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#07080c");
    bg.addColorStop(1, "#110f12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    s.lights.forEach((l) => {
      l.x += l.dx * dt;
      if (l.x < -120) l.x = w + 100; else if (l.x > w + 120) l.x = -100;
      // brightness drifts over 15 to 30 seconds, never a flash
      const a = 0.1 + 0.05 * Math.sin(t * l.sp + l.ph);
      glow(ctx, l.x, l.y, l.r, l.hue, a);
    });
    ctx.globalCompositeOperation = "source-over";
    // the sea and the fire share the screen by how far each leans
    const tot = s.sea + s.fire || 1;
    shore(ctx, w, h, t, away * (s.sea / tot), s);
    fire(ctx, w, h, t, away * (s.fire / tot), s, dt);
    const dropA = 1 - away * 0.85;
    s.drops.forEach((d) => {
      if (d.hold > 0) d.hold -= dt;
      else { d.y += d.v * dt; if (Math.random() < 0.004) d.hold = rand(0.5, 3); }
      if (d.y > h + 4) { d.y = -4; d.x = rand(0, w); }
      ctx.fillStyle = `rgba(190,200,220,${0.16 * dropA})`;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(190,200,220,${0.05 * dropA})`;
      ctx.fillRect(d.x - d.r * 0.35, d.y - d.r * 9, d.r * 0.7, d.r * 9);
    });
  },
};
