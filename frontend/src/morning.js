const rand = (a, b) => a + Math.random() * (b - a);
const ease = (x) => x * x * (3 - 2 * x);

const mote = (w, h, y) => ({ x: rand(0, w), y: y ?? rand(0, h), r: rand(1.5, 4), sp: rand(0.15, 0.45), ph: rand(0, 10) });

// "good morning": a warm sky that brightens slowly, a rising sun glow, soft swaying light beams and floating gold motes
export const morning = {
  id: "morning",
  name: "good morning",
  subtitle: "Morning: light coming back, warm and hopeful",
  init(w, h) {
    return { motes: Array.from({ length: 70 }, () => mote(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k) {
    const b = ease(Math.min(1, t / 10));
    ctx.globalCompositeOperation = "source-over";
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `hsl(205, ${45 + 20 * b}%, ${18 + 40 * b}%)`);
    sky.addColorStop(0.55, `hsl(35, ${55 + 30 * b}%, ${22 + 42 * b}%)`);
    sky.addColorStop(1, `hsl(28, ${70 + 20 * b}%, ${28 + 40 * b}%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sx = w * 0.62, sy = h * (1.05 - 0.4 * b) + Math.sin(t * 0.05) * h * 0.01;
    const R = Math.max(w, h) * 0.7;
    const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
    sun.addColorStop(0, `rgba(255, 250, 225, ${0.8 * b})`);
    sun.addColorStop(0.08, `rgba(255, 228, 160, ${0.7 * b})`);
    sun.addColorStop(0.4, `rgba(255, 190, 110, ${0.25 * b})`);
    sun.addColorStop(1, "rgba(255, 190, 110, 0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(sx, sy);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(t * 0.07 + i) * 0.05;
      const g = ctx.createLinearGradient(0, 0, Math.cos(a) * R, Math.sin(a) * R);
      g.addColorStop(0, `rgba(255, 240, 200, ${0.07 * b})`);
      g.addColorStop(1, "rgba(255, 240, 200, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.06) * R, Math.sin(a - 0.06) * R);
      ctx.lineTo(Math.cos(a + 0.06) * R, Math.sin(a + 0.06) * R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    s.motes.forEach((m, i) => {
      m.y -= m.sp * k;
      m.x += Math.sin(t * 0.3 + m.ph) * 0.15 * k;
      if (m.y < -10) { s.motes[i] = mote(w, h, h + 10); return; }
      ctx.fillStyle = `rgba(255, 236, 180, ${(0.25 + 0.15 * Math.sin(t * 0.5 + m.ph)) * b})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
  },
};
