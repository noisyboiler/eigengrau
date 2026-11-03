import { glow } from "@/vessels";

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const fade = (ctx, w, h, a, c = "8,8,10") => {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = `rgba(${c},${a})`;
  ctx.fillRect(0, 0, w, h);
};

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const newSnake = (cols, rows) => {
  const x = Math.floor(cols / 2), y = Math.floor(rows / 2);
  return { body: Array.from({ length: 6 }, (_, i) => ({ x: x - i, y })), dir: [1, 0], grow: 0 };
};

const placeFood = (s) => {
  let f;
  do f = { x: Math.floor(rand(0, s.cols)), y: Math.floor(rand(0, s.rows)) };
  while (s.snake.body.some((b) => b.x === f.x && b.y === f.y));
  return f;
};

const stepSnake = (s) => {
  const { body, dir } = s.snake;
  const head = body[0];
  const wrap = (x, n) => (x + n) % n;
  const opts = DIRS.filter(([dx, dy]) => dx !== -dir[0] || dy !== -dir[1])
    .map(([dx, dy]) => ({ d: [dx, dy], p: { x: wrap(head.x + dx, s.cols), y: wrap(head.y + dy, s.rows) } }))
    .filter(({ p }) => !body.slice(0, -1).some((b) => b.x === p.x && b.y === p.y));
  if (!opts.length || body.length > 140) {
    s.snake = newSnake(s.cols, s.rows);
    s.food = placeFood(s);
    return;
  }
  const dist = (p) => Math.abs(p.x - s.food.x) + Math.abs(p.y - s.food.y);
  opts.sort((a, b) => dist(a.p) - dist(b.p) + (Math.random() - 0.5) * 0.6);
  const { d, p } = opts[0];
  s.snake.dir = d;
  body.unshift(p);
  if (p.x === s.food.x && p.y === s.food.y) {
    s.snake.grow += 4;
    s.food = placeFood(s);
  }
  if (s.snake.grow > 0) s.snake.grow--;
  else body.pop();
};

export const snake = {
  id: "snake",
  name: "Snake",
  subtitle: "A neon snake hunting glowing snacks",
  init(w, h) {
    const cell = Math.max(18, Math.round(Math.min(w, h) / 30));
    const s = { cell, cols: Math.floor(w / cell), rows: Math.floor(h / cell), acc: 0 };
    s.snake = newSnake(s.cols, s.rows);
    s.food = placeFood(s);
    return s;
  },
  draw(ctx, w, h, t, s, p, k) {
    fade(ctx, w, h, 0.35, "4,10,6");
    s.acc += k * 0.4;
    while (s.acc >= 1) { s.acc -= 1; stepSnake(s); }
    const { cell } = s;
    const ox = (w - s.cols * cell) / 2, oy = (h - s.rows * cell) / 2;
    ctx.globalCompositeOperation = "lighter";
    const fx = ox + (s.food.x + 0.5) * cell, fy = oy + (s.food.y + 0.5) * cell;
    glow(ctx, fx, fy, cell * (1.2 + 0.3 * Math.sin(t * 6)), "330,100%,60%", 0.5);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#ff4fd8";
    ctx.fillRect(fx - cell * 0.25, fy - cell * 0.25, cell * 0.5, cell * 0.5);
    const n = s.snake.body.length;
    s.snake.body.forEach((b, i) => {
      const l = 62 - (i / n) * 30;
      ctx.fillStyle = `hsl(${120 + Math.sin(t + i * 0.2) * 20},100%,${l}%)`;
      const pad = i === 0 ? 1 : 3;
      ctx.fillRect(ox + b.x * cell + pad, oy + b.y * cell + pad, cell - pad * 2, cell - pad * 2);
    });
    const hd = s.snake.body[0];
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, ox + (hd.x + 0.5) * cell, oy + (hd.y + 0.5) * cell, cell * 2, "120,100%,55%", 0.25 + p * 0.2);
  },
};

const makeWorm = (w, h) => {
  const x = rand(0, w), y = rand(0, h);
  const r = rand(9, 17) * Math.max(0.6, Math.min(w, h) / 900);
  const angle = rand(0, TAU);
  return { r, angle, speed: rand(0.5, 1.1), ph: rand(0, TAU), hue: rand(345, 362) % 360,
    pts: Array.from({ length: 34 }, (_, i) => ({ x: x - Math.cos(angle) * i * r * 0.75, y: y - Math.sin(angle) * i * r * 0.75 })) };
};

const soil = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#1a110b";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 900; i++) {
    g.fillStyle = `rgba(${rand(60, 110)},${rand(40, 70)},${rand(20, 40)},${rand(0.15, 0.5)})`;
    g.beginPath();
    g.arc(rand(0, w), rand(0, h), rand(0.6, 3.2), 0, TAU);
    g.fill();
  }
  return c;
};

export const worm = {
  id: "worm",
  name: "Worm",
  subtitle: "Pink earthworms wriggling through dark soil",
  init(w, h) {
    return { bg: soil(w, h), worms: Array.from({ length: 6 }, () => makeWorm(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(s.bg, 0, 0);
    s.worms.forEach((wm, idx) => {
      wm.angle += (Math.sin(t * 0.8 + wm.ph) * 0.03 + rand(-0.01, 0.01)) * k;
      const head = wm.pts[0];
      head.x += Math.cos(wm.angle) * wm.speed * k;
      head.y += Math.sin(wm.angle) * wm.speed * k;
      const m = wm.r * 40;
      if (head.x < -m || head.x > w + m || head.y < -m || head.y > h + m) s.worms[idx] = makeWorm(w, h);
      const gap = wm.r * 0.75;
      for (let i = 1; i < wm.pts.length; i++) {
        const a = wm.pts[i - 1], b = wm.pts[i];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d > gap) { b.x = a.x + (dx / d) * gap; b.y = a.y + (dy / d) * gap; }
      }
      for (let i = wm.pts.length - 1; i >= 0; i--) {
        const pt = wm.pts[i];
        const taper = 0.55 + 0.45 * Math.sin((i / wm.pts.length) * Math.PI * 0.9 + 0.25);
        const r = wm.r * taper * (1 + 0.16 * Math.sin(i * 0.55 - t * 7 + wm.ph));
        const band = i >= 7 && i <= 10;
        const l = band ? 48 : 62 + (i % 2 ? 4 : -3) + p * 8;
        const g = ctx.createRadialGradient(pt.x - r * 0.3, pt.y - r * 0.3, r * 0.1, pt.x, pt.y, r);
        g.addColorStop(0, `hsl(${wm.hue},${band ? 55 : 45}%,${l + 14}%)`);
        g.addColorStop(1, `hsl(${wm.hue},40%,${l - 22}%)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, TAU);
        ctx.fill();
      }
    });
  },
};

const spawnBubble = (g) => ({ x: g.cx + rand(-g.R * 0.15, g.R * 0.15), y: g.apex - rand(5, 20), r: rand(1.5, 4), v: rand(0.4, 1) });

export const cocktail = {
  id: "cocktail",
  name: "Cocktail",
  subtitle: "A swaying neon cocktail with rising bubbles",
  init(w, h) {
    const R = Math.min(w, h) * 0.26;
    return {
      bokeh: Array.from({ length: 28 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(20, 90), hue: Math.random() < 0.5 ? rand(15, 50) : rand(290, 335), ph: rand(0, TAU) })),
      bubbles: [],
      g: { cx: w / 2, top: h * 0.2, R, apex: h * 0.2 + R * 1.05 },
    };
  },
  draw(ctx, w, h, t, s, p, k) {
    fade(ctx, w, h, 1, "11,7,16");
    ctx.globalCompositeOperation = "lighter";
    s.bokeh.forEach((b) => {
      b.y -= 0.15 * k;
      if (b.y < -b.r) b.y = h + b.r;
      glow(ctx, b.x + Math.sin(t * 0.3 + b.ph) * 20, b.y, b.r, `${b.hue},90%,55%`, 0.05 + 0.03 * Math.sin(t + b.ph));
    });
    const { cx, top, R, apex } = s.g;
    const sway = Math.sin(t * 0.8) * 0.06;
    const base = apex + R * 0.95;
    ctx.save();
    ctx.translate(cx, base);
    ctx.rotate(sway);
    ctx.translate(-cx, -base);
    ctx.globalCompositeOperation = "source-over";
    const level = top + R * 0.28;
    const hue = (t * 12) % 360;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - R, top);
    ctx.lineTo(cx + R, top);
    ctx.lineTo(cx, apex);
    ctx.closePath();
    ctx.clip();
    const lg = ctx.createLinearGradient(0, level, 0, apex);
    lg.addColorStop(0, `hsla(${hue},95%,${62 + p * 10}%,0.95)`);
    lg.addColorStop(1, `hsla(${(hue + 50) % 360},95%,45%,0.95)`);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(cx - R, apex);
    for (let x = -R; x <= R; x += 6) {
      ctx.lineTo(cx + x, level + Math.sin(x * 0.035 + t * 2.5) * R * 0.025 - x * sway * 0.6);
    }
    ctx.lineTo(cx + R, apex);
    ctx.closePath();
    ctx.fill();
    if (Math.random() < 0.25 * k) s.bubbles.push(spawnBubble(s.g));
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1;
    s.bubbles = s.bubbles.filter((b) => {
      b.y -= b.v * k;
      b.x += Math.sin(t * 3 + b.y * 0.05) * 0.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.stroke();
      return b.y > level + 4;
    });
    ctx.restore();
    ctx.strokeStyle = "rgba(235,240,255,0.75)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - R, top);
    ctx.lineTo(cx, apex);
    ctx.lineTo(cx + R, top);
    ctx.moveTo(cx, apex);
    ctx.lineTo(cx, base);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + R, top);
    ctx.ellipse(cx, top, R, R * 0.08, 0, 0, TAU);
    ctx.moveTo(cx + R * 0.45, base);
    ctx.ellipse(cx, base, R * 0.45, R * 0.06, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.78, top + R * 0.12);
    ctx.lineTo(cx - R * 0.25, apex - R * 0.35);
    ctx.stroke();
    const bob = Math.sin(t * 2.5) * R * 0.03;
    ctx.strokeStyle = "#d6b27a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.55, top - R * 0.45);
    ctx.lineTo(cx + R * 0.05, level + R * 0.2 + bob);
    ctx.stroke();
    const chx = cx + R * 0.16, chy = level + R * 0.1 + bob;
    const cg = ctx.createRadialGradient(chx - 4, chy - 4, 1, chx, chy, R * 0.11);
    cg.addColorStop(0, "#ff8a9a");
    cg.addColorStop(1, "#b0001e");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(chx, chy, R * 0.11, 0, TAU);
    ctx.fill();
    const lx = cx + R * 0.95, ly = top;
    ctx.fillStyle = "#ffe14d";
    ctx.beginPath();
    ctx.arc(lx, ly, R * 0.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,230,0.9)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + Math.cos((i / 8) * TAU) * R * 0.17, ly + Math.sin((i / 8) * TAU) * R * 0.17);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, cx, level + R * 0.3, R * 1.1, `${hue},90%,55%`, 0.12 + p * 0.1);
  },
};
