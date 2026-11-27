import { hypno } from "@/hypnoSounds";
import { BLAST_MS, drawBlast } from "@/explodingHead";

const rand = (a, b) => a + Math.random() * (b - a);
const MIN_FLASH_GAP = 1200;
const SHAKE_MS = 700;

const ledge = (w, h) => ({ y: h + rand(20, h), x: rand(-w * 0.2, w * 0.6), len: rand(w * 0.3, w * 0.9), lit: Math.random() < 0.4 });

export const hypnagogic = {
  id: "hypnagogic",
  name: "Hypnagogic Hallucinations",
  subtitle: "Drifting off in a black room: bangs, slamming doors, head explosions and fuzz",
  init(w, h) {
    return {
      ledges: Array.from({ length: 5 }, () => ledge(w, h)),
      lurch: 0, nextLurch: performance.now() + rand(5000, 12000), lastFlash: 0, nextFlash: performance.now() + rand(4000, 10000), seenBang: hypno.flashAt,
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
    ctx.globalCompositeOperation = "source-over";
    if (!hypno.sleep) {
      const bangFlash = hypno.flashAt > s.seenBang;
      if (bangFlash && now - hypno.flashAt > 1500) s.seenBang = hypno.flashAt;
      if ((bangFlash || now > s.nextFlash) && now - s.lastFlash >= MIN_FLASH_GAP) {
        s.lastFlash = now;
        s.blast = { x: rand(0.25, 0.75), y: rand(0.3, 0.7), strong: bangFlash && hypno.strong };
        s.seenBang = hypno.flashAt;
        s.nextFlash = now + rand(5000, 14000);
        window.__hypnoFlashes = (window.__hypnoFlashes || 0) + 1;
      }
      const age = now - s.lastFlash;
      s.blastAge = age;
    }
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    if (!hypno.sleep && s.blastAge < BLAST_MS) drawBlast(ctx, w, h, s.blastAge, s.blast);
    const shakeAge = now - Math.max(s.lastFlash, s.lurchAt || 0);
    const style = ctx.canvas.style;
    if (!hypno.sleep && shakeAge < SHAKE_MS) {
      const a = (1 - shakeAge / SHAKE_MS) ** 2 * (s.blast?.strong && s.lastFlash >= (s.lurchAt || 0) ? 1.6 : 1);
      style.transform = `translate(${rand(-1, 1) * 38 * a}px, ${rand(-1, 1) * 30 * a}px) rotate(${rand(-1, 1) * 1.6 * a}deg) scale(1.08)`;
      window.__hypnoShake = a;
    } else if (style.transform !== "scale(1.08)") {
      style.transform = "scale(1.08)";
      window.__hypnoShake = 0;
    }
  },
};
