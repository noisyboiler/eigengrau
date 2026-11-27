import { hypno } from "@/hypnoSounds";

const rand = (a, b) => a + Math.random() * (b - a);
const MIN_FLASH_GAP = 1200;

const mote = (w, h, y = rand(0, h)) => ({ x: rand(0, w), y, z: rand(0.2, 1), hue: rand(200, 280) });
const ledge = (w, h) => ({ y: h + rand(20, h), x: rand(-w * 0.2, w * 0.6), len: rand(w * 0.3, w * 0.9), lit: Math.random() < 0.4 });

export const hypnagogic = {
  id: "hypnagogic",
  name: "Hypnagogic Hallucinations",
  subtitle: "Drifting off: falling, sudden bangs, noises and flashes of light",
  init(w, h) {
    return {
      motes: Array.from({ length: 220 }, () => mote(w, h)),
      ledges: Array.from({ length: 5 }, () => ledge(w, h)),
      lurch: 0, nextLurch: performance.now() + rand(5000, 12000), lastFlash: 0, nextFlash: performance.now() + rand(4000, 10000), seenBang: hypno.flashAt,
    };
  },
  draw(ctx, w, h, t, s, p, k) {
    const now = performance.now();
    if (now > s.nextLurch) { s.lurch = 1; s.nextLurch = now + rand(6000, 15000); window.__hypnoLurches = (window.__hypnoLurches || 0) + 1; }
    s.lurch *= 0.95;
    const fall = (1.4 + s.lurch * 14) * k;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(6,6,12,0.45)";
    ctx.fillRect(0, 0, w, h);
    const sway = Math.sin(t * 0.3) * 12 + s.lurch * rand(-6, 6);
    s.ledges.forEach((l, i) => {
      l.y -= fall * 1.6;
      if (l.y < -40) s.ledges[i] = ledge(w, h);
      const a = 0.08 + (l.lit ? 0.06 : 0);
      ctx.fillStyle = l.lit ? `rgba(200,180,140,${a})` : `rgba(140,150,190,${a})`;
      ctx.fillRect(l.x + sway, l.y, l.len, 2 + s.lurch * 3);
    });
    ctx.globalCompositeOperation = "lighter";
    s.motes.forEach((m, i) => {
      const dy = fall * (0.6 + m.z * 2.4);
      m.y -= dy;
      if (m.y < -20) s.motes[i] = mote(w, h, h + rand(0, 40));
      ctx.strokeStyle = `hsla(${m.hue},40%,75%,${0.1 + m.z * 0.25})`;
      ctx.lineWidth = 1.2 + m.z * 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x + sway * m.z, m.y);
      ctx.lineTo(m.x + sway * m.z, m.y + 0.5 + dy * s.lurch * 5);
      ctx.stroke();
    });
    ctx.globalCompositeOperation = "source-over";
    if (!hypno.sleep) {
      const bangFlash = hypno.flashAt > s.seenBang;
      if (bangFlash && now - hypno.flashAt > 1500) s.seenBang = hypno.flashAt;
      if ((bangFlash || now > s.nextFlash) && now - s.lastFlash >= MIN_FLASH_GAP) {
        s.lastFlash = now;
        s.seenBang = hypno.flashAt;
        s.nextFlash = now + rand(5000, 14000);
        window.__hypnoFlashes = (window.__hypnoFlashes || 0) + 1;
      }
      const age = now - s.lastFlash;
      if (age < 350) {
        ctx.fillStyle = `rgba(235,230,255,${0.55 * (1 - age / 350)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};
