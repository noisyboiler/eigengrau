import { hypno } from "@/hypnoSounds";

const rand = (a, b) => a + Math.random() * (b - a);
const MIN_FLASH_GAP = 1200;
const SHAKE_MS = 700;
const RISE_MS = 3500;
const GLOW_MS = 10000;

const ledge = (w, h) => ({ y: h + rand(20, h), x: rand(-w * 0.2, w * 0.6), len: rand(w * 0.3, w * 0.9), lit: Math.random() < 0.4 });

// slow sunrise-like swell of warm light from low on the screen, no hard flash
const sunrise = (ctx, w, h, age, at) => {
  const env = age < RISE_MS ? (1 - Math.cos((age / RISE_MS) * Math.PI)) / 2 : Math.max(0, 1 - (age - RISE_MS) / (GLOW_MS - RISE_MS)) ** 1.5;
  const peak = at.strong ? 0.42 : 0.3;
  const x = w * at.x, y = h * (1.05 - env * 0.25), R = Math.hypot(w, h);
  const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.35 + env * 0.3));
  g.addColorStop(0, `rgba(255,214,150,${peak * env})`);
  g.addColorStop(0.35, `rgba(235,140,70,${peak * 0.7 * env})`);
  g.addColorStop(0.7, `rgba(140,60,40,${peak * 0.35 * env})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
};

export const hypnagogic = {
  id: "hypnagogic",
  name: "Hypnagogic Hallucinations",
  subtitle: "Drifting off in a black room: bangs, slamming doors, head explosions and fuzz",
  init(w, h) {
    return {
      ledges: Array.from({ length: 5 }, () => ledge(w, h)),
      glows: [], strong: false,
      lurch: 0, nextLurch: performance.now() + rand(5000, 12000), lastFlash: -1e9, nextFlash: performance.now() + rand(4000, 10000), seenBang: hypno.flashAt,
    };
  },
  draw(ctx, w, h, t, s, p, k) {
    const now = performance.now();
    if (now > s.nextLurch) { s.lurch = 1; s.lurchAt = now; s.nextLurch = now + rand(6000, 15000); window.__hypnoLurches = (window.__hypnoLurches || 0) + 1; }
    s.lurch *= 0.95;
    const fall = (1.4 + s.lurch * 14) * k;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const sway = Math.sin(t * 0.3) * 12 + s.lurch * rand(-6, 6);
    s.ledges.forEach((l, i) => {
      l.y -= fall * 1.6;
      if (l.y < -40) s.ledges[i] = ledge(w, h);
      const a = 0.035 + (l.lit ? 0.025 : 0);
      ctx.fillStyle = l.lit ? `rgba(200,180,140,${a})` : `rgba(140,150,190,${a})`;
      ctx.fillRect(l.x + sway, l.y, l.len, 2 + s.lurch * 3);
    });
    if (!hypno.sleep) {
      const bangFlash = hypno.flashAt > s.seenBang;
      if (bangFlash && now - hypno.flashAt > 1500) s.seenBang = hypno.flashAt;
      if ((bangFlash || now > s.nextFlash) && now - s.lastFlash >= MIN_FLASH_GAP) {
        s.lastFlash = now;
        s.strong = bangFlash && hypno.strong;
        s.glows.push({ at: now, x: rand(0.25, 0.75), strong: s.strong });
        s.seenBang = hypno.flashAt;
        s.nextFlash = now + rand(9000, 20000);
        window.__hypnoFlashes = (window.__hypnoFlashes || 0) + 1;
      }
      s.glows = s.glows.filter((g) => now - g.at < GLOW_MS);
      s.glows.forEach((g) => sunrise(ctx, w, h, now - g.at, g));
    }
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    // shake the whole stage: the room is black, so moving only the canvas would be invisible
    const shakeAge = now - Math.max(s.lastFlash, s.lurchAt || 0);
    const style = ctx.canvas.parentElement.style;
    if (!hypno.sleep && shakeAge < SHAKE_MS) {
      const a = (1 - shakeAge / SHAKE_MS) ** 2 * (s.strong && s.lastFlash >= (s.lurchAt || 0) ? 1.6 : 1);
      style.transform = `translate(${rand(-1, 1) * 38 * a}px, ${rand(-1, 1) * 30 * a}px) rotate(${rand(-1, 1) * 1.6 * a}deg)`;
      window.__hypnoShake = a;
    } else if (style.transform) {
      style.transform = "";
      window.__hypnoShake = 0;
    }
  },
};
