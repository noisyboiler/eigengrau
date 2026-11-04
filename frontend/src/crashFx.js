const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const BLOOD = "rgb(48,0,2)";
export const BOOM_LENGTH = 130;

const paintCanal = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const g = c.getContext("2d");
  const vx = w / 2, vy = h * 0.38;
  g.fillStyle = "#0d0b0a";
  g.fillRect(0, 0, w, h);
  const wall = (pts, top, bottom) => {
    const lg = g.createLinearGradient(0, vy, 0, h);
    lg.addColorStop(0, top);
    lg.addColorStop(1, bottom);
    g.fillStyle = lg;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  wall([[0, h * 0.05], [vx - w * 0.06, vy], [vx - w * 0.1, vy + h * 0.04], [0, h * 0.75]], "#2a2724", "#46403a");
  wall([[w, h * 0.05], [vx + w * 0.06, vy], [vx + w * 0.1, vy + h * 0.04], [w, h * 0.75]], "#2a2724", "#46403a");
  wall([[0, h * 0.75], [vx - w * 0.1, vy + h * 0.04], [vx + w * 0.1, vy + h * 0.04], [w, h * 0.75], [w, h], [0, h]], "#1f1d1b", "#3a3530");
  g.strokeStyle = "rgba(0,0,0,0.45)";
  g.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const f = i / 9;
    g.beginPath();
    g.moveTo(vx - w * 0.1 - (w * 0.4) * f * f, vy + h * 0.04 + (h * 0.71) * f * f);
    g.lineTo(vx + w * 0.1 + (w * 0.4) * f * f, vy + h * 0.04 + (h * 0.71) * f * f);
    g.stroke();
  }
  g.fillStyle = "rgba(120,140,160,0.12)";
  g.beginPath();
  g.ellipse(vx, h * 0.9, w * 0.18, h * 0.05, 0, 0, TAU);
  g.fill();
  return c;
};

export const makeBoom = (w, h, cx, cy, cells) => {
  const debris = cells.map((p) => ({ ...p, c: "120,255,120", size: p.size }));
  for (let i = 0; i < 220; i++) debris.push({ x: cx, y: cy, c: Math.random() < 0.6 ? "110,104,96" : "70,66,60", size: rand(4, 22) });
  debris.forEach((d) => {
    const a = rand(0, TAU), v = rand(6, 26);
    d.vx = Math.cos(a) * v; d.vy = Math.sin(a) * v - rand(2, 10); d.rot = 0; d.spin = rand(-0.4, 0.4);
  });
  const blood = Array.from({ length: 260 }, () => {
    const a = rand(0, TAU), v = rand(4, 30);
    return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rand(0, 8), r: rand(2, 9), stuck: false };
  });
  const splats = Array.from({ length: 48 }, () => {
    const r = rand(10, 46);
    return {
      x: rand(0, w), y: Math.random() < 0.25 ? rand(-20, h * 0.08) : rand(0, h * 0.85), r, at: rand(2, 22),
      lobes: Array.from({ length: 6 }, () => ({ dx: rand(-0.7, 0.7) * r, dy: rand(-0.5, 0.4) * r, r: rand(0.35, 0.75) * r })),
      specks: Array.from({ length: 8 }, () => ({ dx: rand(-2.2, 2.2) * r, dy: rand(-1.6, 1.6) * r, r: rand(1, 4) })),
      drips: Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => ({
        dx: rand(-0.5, 0.5) * r, wd: rand(0.2, 0.38) * r, speed: rand(1, 3.2), max: rand(h * 0.15, h * 0.75), ph: rand(0, TAU),
      })),
    };
  });
  return { age: 0, cx, cy, canal: paintCanal(w, h), fire: [], smoke: [], debris, blood, splats };
};

const drawFire = (ctx, b, k) => {
  if (b.age < 40) for (let i = 0; i < 6; i++) b.fire.push({ x: b.cx + rand(-40, 40), y: b.cy + rand(-30, 30), r: rand(30, 90), vx: rand(-6, 6), vy: rand(-7, -1), life: 1 });
  ctx.globalCompositeOperation = "lighter";
  b.fire = b.fire.filter((f) => {
    f.x += f.vx * k; f.y += f.vy * k; f.r += 3 * k; f.life -= 0.035 * k;
    if (f.life < 0.45 && Math.random() < 0.15) b.smoke.push({ x: f.x, y: f.y, r: f.r, life: 1 });
    const hue = 15 + f.life * 40;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    g.addColorStop(0, `hsla(${hue},100%,${45 + f.life * 45}%,${f.life * 0.55})`);
    g.addColorStop(1, `hsla(${hue - 10},100%,30%,0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
    return f.life > 0;
  });
  ctx.globalCompositeOperation = "source-over";
  b.smoke = b.smoke.filter((s) => {
    s.y -= 2 * k; s.r += 2 * k; s.life -= 0.02 * k;
    ctx.fillStyle = `rgba(12,10,10,${s.life * 0.35})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    return s.life > 0;
  });
};

export const drawBoom = (ctx, w, h, b, k) => {
  b.age += k;
  const shake = Math.max(0, 1 - b.age / 30) * 28;
  ctx.save();
  ctx.translate(rand(-shake, shake), rand(-shake, shake));
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(b.canal, -30, -30, w + 60, h + 60);
  const heat = Math.max(0, 1 - b.age / 60);
  ctx.fillStyle = `rgba(255,90,20,${heat * 0.25})`;
  ctx.fillRect(-30, -30, w + 60, h + 60);
  drawFire(ctx, b, k);
  b.debris.forEach((d) => {
    d.x += d.vx * k; d.y += d.vy * k; d.vy += 0.6 * k; d.vx *= 0.99; d.rot += d.spin * k;
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
    ctx.fillStyle = `rgba(${d.c},${Math.max(0, 1 - b.age / BOOM_LENGTH)})`;
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size * 0.7);
    ctx.restore();
  });
  b.blood.forEach((p) => {
    if (!p.stuck) {
      p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.8 * k;
      if (p.y > h * 0.8 && Math.random() < 0.3) p.stuck = true;
    }
    ctx.fillStyle = p.stuck ? "rgba(40,0,2,0.92)" : "rgba(70,0,4,0.95)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.stuck ? p.r * 2.2 : p.r, p.r, 0, 0, TAU); ctx.fill();
  });
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  b.splats.forEach((s) => {
    if (b.age < s.at) return;
    const since = b.age - s.at;
    const grow = Math.min(1, since / 4);
    ctx.fillStyle = BLOOD;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.6 * grow, 0, TAU); ctx.fill();
    s.lobes.forEach((l) => { ctx.beginPath(); ctx.arc(s.x + l.dx * grow, s.y + l.dy * grow, l.r * grow, 0, TAU); ctx.fill(); });
    s.specks.forEach((p) => { ctx.beginPath(); ctx.arc(s.x + p.dx * grow, s.y + p.dy * grow, p.r, 0, TAU); ctx.fill(); });
    ctx.fillStyle = "rgba(160,30,30,0.22)";
    ctx.beginPath(); ctx.ellipse(s.x - s.r * 0.2, s.y - s.r * 0.25, s.r * 0.25 * grow, s.r * 0.12 * grow, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = BLOOD;
    s.drips.forEach((d) => {
      const len = Math.min(d.max, since * d.speed * (1 - 0.35 * Math.min(1, since / 90)));
      if (len <= 0) return;
      const x = s.x + d.dx;
      ctx.beginPath();
      ctx.moveTo(x - d.wd, s.y);
      for (let y = 0; y <= len; y += 12) ctx.lineTo(x - d.wd * (1 - 0.4 * (y / d.max)) + Math.sin(y * 0.05 + d.ph) * 1.5, s.y + y);
      ctx.lineTo(x + d.wd * 0.6, s.y + len);
      for (let y = len; y >= 0; y -= 12) ctx.lineTo(x + d.wd * (1 - 0.4 * (y / d.max)) + Math.sin(y * 0.05 + d.ph) * 1.5, s.y + y);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, s.y + len, d.wd * 1.15, d.wd * 1.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "rgba(170,40,40,0.25)";
      ctx.fillRect(x - d.wd * 0.55, s.y + d.wd, d.wd * 0.22, Math.max(0, len - d.wd * 2));
      ctx.beginPath(); ctx.ellipse(x - d.wd * 0.35, s.y + len - d.wd * 0.4, d.wd * 0.3, d.wd * 0.45, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = BLOOD;
    });
  });
  const flash = Math.max(0, 1 - b.age / 8);
  if (flash) { ctx.fillStyle = `rgba(255,250,230,${flash})`; ctx.fillRect(0, 0, w, h); }
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, "rgba(80,0,0,0)");
  vg.addColorStop(1, `rgba(80,0,0,${0.55 + 0.25 * Math.sin(b.age * 0.4)})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  return b.age > BOOM_LENGTH;
};
