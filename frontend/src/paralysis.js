const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const PLACES = [
  { x: 0.14, y: 0.95, s: 0.85, lean: 0.04 },
  { x: 0.86, y: 0.95, s: 0.85, lean: -0.04 },
  { x: 0.5, y: 0.98, s: 0.55, lean: 0 },
  { x: 0.5, y: 1.25, s: 1.35, lean: 0 },
  { x: 0.3, y: 0.9, s: 0.4, lean: 0.02 },
];
const TINTS = [[21, 16, 25], [14, 20, 20], [24, 14, 14], [16, 16, 24], [20, 19, 15]];

const scene = (w, h) => ({
  start: performance.now(), dur: rand(28000, 60000),
  place: pick(PLACES), tint: pick(TINTS), door: Math.random() < 0.5, doorX: rand(0.2, 0.8),
  hands: Math.random() < 0.45, handSide: Math.random() < 0.5 ? -1 : 1,
  weight: Math.random() < 0.5, ceiling: Math.random() < 0.5, cx: rand(0.2, 0.8),
});

const figure = (ctx, x, y, hgt, a, lean) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.globalAlpha = a;
  ctx.filter = "blur(14px)";
  ctx.fillStyle = "#020103";
  ctx.beginPath();
  ctx.ellipse(0, -hgt * 0.82, hgt * 0.09, hgt * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-hgt * 0.07, -hgt * 0.72);
  ctx.quadraticCurveTo(-hgt * 0.26, -hgt * 0.66, -hgt * 0.24, -hgt * 0.3);
  ctx.lineTo(-hgt * 0.2, hgt * 0.1);
  ctx.lineTo(hgt * 0.2, hgt * 0.1);
  ctx.lineTo(hgt * 0.24, -hgt * 0.3);
  ctx.quadraticCurveTo(hgt * 0.26, -hgt * 0.66, hgt * 0.07, -hgt * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const hands = (ctx, w, h, side, reach, a) => {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.filter = "blur(10px)";
  ctx.fillStyle = "#030204";
  const x0 = side < 0 ? -20 : w + 20;
  for (let i = 0; i < 4; i++) {
    const y = h * (0.3 + i * 0.12);
    const len = w * reach * (0.7 + i * 0.1);
    ctx.beginPath();
    ctx.ellipse(x0 - side * len * 0.5, y, len * 0.5, h * 0.018, side * 0.08 * (i - 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export const paralysis = {
  id: "paralysis",
  name: "Sleep Paralysis",
  subtitle: "Half awake in REM, unable to move, something in the room keeps changing",
  init(w, h) {
    const c = Object.assign(document.createElement("canvas"), { width: Math.ceil(w / 5), height: Math.ceil(h / 5) });
    const first = scene(w, h);
    return { c, cx: c.getContext("2d"), cur: first, prev: first, scenes: 1 };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    if (now - s.cur.start > s.cur.dur) {
      s.prev = s.cur;
      s.cur = scene(w, h);
      s.scenes += 1;
    }
    window.__paralysisScenes = s.scenes;
    const sc = s.cur;
    const life = (now - sc.start) / sc.dur;
    const presence = Math.sin(Math.min(1, life) * Math.PI) ** 2;
    window.__paralysisFigure = presence;
    const tint = blend(s.prev.tint, sc.tint, Math.min(1, (now - sc.start) / 8000));
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, `rgb(${tint.map(Math.round).join(",")})`);
    bg.addColorStop(1, `rgb(${tint.map((v) => Math.round(v * 0.5)).join(",")})`);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const { cx, c } = s;
    const img = cx.createImageData(c.width, c.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 26;
      img.data[i] = v + 6; img.data[i + 1] = v; img.data[i + 2] = v + 10; img.data[i + 3] = 70;
    }
    cx.putImageData(img, 0, 0);
    ctx.drawImage(c, 0, 0, w, h);

    if (sc.door) {
      const dx = w * sc.doorX, open = 4 + presence * 22;
      const g = ctx.createLinearGradient(dx - open * 3, 0, dx + open * 3, 0);
      g.addColorStop(0, "rgba(120,110,95,0)");
      g.addColorStop(0.5, `rgba(120,110,95,${0.05 + presence * 0.06})`);
      g.addColorStop(1, "rgba(120,110,95,0)");
      ctx.fillStyle = g;
      ctx.fillRect(dx - open * 3, h * 0.12, open * 6, h * 0.8);
    }
    if (sc.ceiling) {
      const r = Math.min(w, h) * (0.2 + presence * 0.15);
      const x = w * sc.cx + Math.sin(t * 0.07) * w * 0.05;
      const g = ctx.createRadialGradient(x, h * 0.05, 0, x, h * 0.05, r);
      g.addColorStop(0, `rgba(0,0,0,${0.35 + presence * 0.35})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, 0, r * 2, r * 1.3);
    }
    const p = sc.place;
    figure(ctx, w * p.x + Math.sin(t * 0.2) * 6, h * p.y, h * p.s * (0.85 + presence * 0.2), 0.15 + presence * 0.7, p.lean * (1 + presence));
    if (sc.hands) hands(ctx, w, h, sc.handSide, 0.08 + presence * 0.18, presence * 0.8);
    if (sc.weight) {
      const g = ctx.createLinearGradient(0, h, 0, h * 0.4);
      g.addColorStop(0, `rgba(0,0,0,${presence * 0.6})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.4, w, h * 0.6);
    }
    const close = 0.55 + 0.12 * Math.sin(t * 0.5) + presence * 0.12;
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.62 - close * 0.4), w / 2, h / 2, Math.max(w, h) * 0.72);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, `rgba(0,0,0,${0.55 + close * 0.35})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};
