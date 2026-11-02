const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

export const glow = (ctx, x, y, r, color, alpha) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `hsla(${color},${alpha})`);
  g.addColorStop(1, `hsla(${color},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

export const makeFish = (w, h) => ({
  x: rand(0, w), y: rand(h * 0.1, h * 0.9),
  size: rand(50, 120), speed: rand(0.15, 0.45) * (Math.random() < 0.5 ? -1 : 1),
  hue: rand(42, 58), ph: rand(0, TAU),
});

export const moveFish = (f, w, t, k) => {
  f.x += f.speed * k;
  f.y += Math.sin(t * 0.4 + f.ph) * 0.25 * k;
  const m = f.size * 3;
  if (f.speed > 0 && f.x > w + m) f.x = -m;
  if (f.speed < 0 && f.x < -m) f.x = w + m;
};

export const drawFish = (ctx, f, t, alpha) => {
  const dir = Math.sign(f.speed) || 1;
  const s = f.size;
  const col = `${f.hue},95%,62%`;
  const wag = Math.sin(t * 2.2 + f.ph);
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 6; k++) {
    const bx = f.x - dir * k * s * 0.35;
    const by = f.y + Math.sin(t * 2.2 + f.ph - k * 0.6) * k * 3;
    glow(ctx, bx, by, s * (1.05 - k * 0.12), col, alpha);
  }
  const tx = f.x - dir * s * 2.3;
  glow(ctx, tx, f.y + wag * s * 0.4 - s * 0.32, s * 0.6, col, alpha * 0.85);
  glow(ctx, tx, f.y + wag * s * 0.4 + s * 0.32, s * 0.6, col, alpha * 0.85);
  glow(ctx, f.x + dir * s * 0.1, f.y - s * 0.4, s * 0.12, "0,0%,100%", alpha * 1.6);
  const open = 0.55 + 0.45 * Math.sin(t * 1.6 + f.ph);
  const mx = f.x + dir * s * 0.75;
  ctx.globalCompositeOperation = "source-over";
  ctx.save();
  ctx.translate(mx, f.y + s * 0.05);
  ctx.scale(0.7, 0.25 + open * 0.75);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.55);
  g.addColorStop(0, `rgba(8,6,4,${Math.min(1, alpha * 9)})`);
  g.addColorStop(0.6, `rgba(20,12,4,${Math.min(1, alpha * 6)})`);
  g.addColorStop(1, "rgba(20,12,4,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.55, 0, TAU);
  ctx.fill();
  ctx.restore();
};

export const createVessels = (w, h) => Array.from({ length: 4 }, () => makeFish(w, h));

export const drawVessels = (ctx, school, w, h, t, p, k) => {
  school.forEach((f) => {
    moveFish(f, w, t, k);
    drawFish(ctx, f, t, 0.025 + p * 0.03);
  });
  if (p > 0.01) {
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, w / 2, h / 2, Math.hypot(w, h) * 0.4, `${40 + p * 20},90%,55%`, p * 0.04);
  }
};
