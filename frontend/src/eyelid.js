const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

const canvas = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  return [c, c.getContext("2d")];
};

const brush = (g, w, h, colors, n, alpha) => {
  g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = rand(0, w), y = rand(0, h), len = rand(w * 0.02, w * 0.08);
    g.strokeStyle = colors[i % colors.length];
    g.globalAlpha = rand(alpha * 0.3, alpha);
    g.lineWidth = rand(h * 0.004, h * 0.015);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + rand(-len, len) * 0.3); g.stroke();
  }
  g.globalAlpha = 1;
};

const hollowFace = (g, x, y, r, skin = "#c9b9a0", stretch = 1.3) => {
  g.fillStyle = skin;
  g.beginPath(); g.ellipse(x, y, r * 0.75, r * stretch, 0, 0, TAU); g.fill();
  g.fillStyle = "#050303";
  [-1, 1].forEach((d) => { g.beginPath(); g.ellipse(x + d * r * 0.3, y - r * 0.2, r * 0.14, r * 0.22, d * 0.2, 0, TAU); g.fill(); });
  g.beginPath(); g.ellipse(x, y + r * 0.55 * stretch, r * 0.12, r * 0.32 * stretch, 0, 0, TAU); g.fill();
};

const halo = (g, x, y, r) => {
  const gr = g.createRadialGradient(x, y, r * 0.6, x, y, r);
  gr.addColorStop(0, "#b8892b"); gr.addColorStop(0.85, "#e0b850"); gr.addColorStop(1, "#5a3c10");
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
};

const saint = (g, x, y, hgt, robe) => {
  halo(g, x, y - hgt * 0.38, hgt * 0.13);
  g.fillStyle = robe;
  g.beginPath();
  g.moveTo(x - hgt * 0.06, y - hgt * 0.3);
  g.quadraticCurveTo(x - hgt * 0.2, y, x - hgt * 0.16, y + hgt * 0.5);
  g.lineTo(x + hgt * 0.16, y + hgt * 0.5);
  g.quadraticCurveTo(x + hgt * 0.2, y, x + hgt * 0.06, y - hgt * 0.3);
  g.fill();
  hollowFace(g, x, y - hgt * 0.38, hgt * 0.075, "#bfae8e", 1.35);
  g.strokeStyle = "#bfae8e"; g.lineWidth = hgt * 0.012;
  [-1, 1].forEach((d) => { g.beginPath(); g.moveTo(x + d * hgt * 0.05, y - hgt * 0.05); g.lineTo(x + d * hgt * 0.03, y + hgt * 0.12); g.stroke(); });
};

const gold = (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#7a5418"); bg.addColorStop(0.5, "#c09238"); bg.addColorStop(1, "#5c3c10");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  brush(g, w, h, ["#d9b25a", "#6e4a14", "#a37a2c"], 500, 0.35);
};

const SCENES = {
  icon(g, w, h) {
    gold(g, w, h);
    saint(g, w / 2, h * 0.55, h * 0.95, "#5a0f12");
    g.fillStyle = "#3a0606";
    for (let i = 0; i < 9; i++) g.fillRect(w / 2 + rand(-h * 0.1, h * 0.1), h * rand(0.5, 0.8), 2, h * rand(0.05, 0.2));
  },
  triptych(g, w, h) {
    gold(g, w, h);
    [0.2, 0.5, 0.8].forEach((f, i) => {
      g.fillStyle = "#1a0e06"; g.fillRect(w * f - w * 0.135, h * 0.05, w * 0.27, h * 0.9);
      g.fillStyle = "#8f6a26"; g.fillRect(w * f - w * 0.12, h * 0.08, w * 0.24, h * 0.84);
      saint(g, w * f, h * 0.56, h * 0.75, ["#16224a", "#5a0f12", "#14361f"][i]);
    });
  },
  glass(g, w, h) {
    g.fillStyle = "#050405"; g.fillRect(0, 0, w, h);
    const cols = ["#5a0d12", "#0f1f55", "#123d22", "#6a5110", "#3a1450"];
    const n = 14;
    for (let i = 0; i < n * 2; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = cols[Math.floor(Math.random() * cols.length)];
      const cw = w / (n * 2), ch = h / n;
      g.beginPath();
      g.moveTo(i * cw + rand(2, 5), j * ch + rand(2, 5)); g.lineTo((i + 1) * cw - rand(2, 5), j * ch + rand(2, 5));
      g.lineTo((i + 1) * cw - rand(2, 5), (j + 1) * ch - rand(2, 5)); g.lineTo(i * cw + rand(2, 5), (j + 1) * ch - rand(2, 5)); g.fill();
    }
    g.globalAlpha = 0.9;
    saint(g, w / 2, h * 0.56, h * 0.9, "#0a0606");
    g.globalAlpha = 1;
  },
  corridor(g, w, h) {
    g.fillStyle = "#070707"; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.48;
    g.strokeStyle = "rgba(120,120,110,0.35)"; g.lineWidth = 2;
    for (let i = 1; i < 9; i++) {
      const k = i / 9;
      g.strokeRect(cx - w * 0.5 * (1 - k), cy - h * 0.5 * (1 - k), w * (1 - k), h * (1 - k) * 1.04);
    }
    const end = g.createRadialGradient(cx, cy, 0, cx, cy, h * 0.12);
    end.addColorStop(0, "rgba(170,160,130,0.6)"); end.addColorStop(1, "rgba(170,160,130,0)");
    g.fillStyle = end; g.fillRect(cx - h * 0.12, cy - h * 0.12, h * 0.24, h * 0.24);
    g.fillStyle = "#000";
    g.beginPath(); g.ellipse(cx, cy - h * 0.06, h * 0.012, h * 0.016, 0, 0, TAU); g.fill();
    g.fillRect(cx - h * 0.014, cy - h * 0.045, h * 0.028, h * 0.1);
  },
  face(g, w, h) {
    g.fillStyle = "#0a0808"; g.fillRect(0, 0, w, h);
    hollowFace(g, w / 2, h * 0.45, h * 0.42, "#8f8577", 1.25);
    brush(g, w, h, ["#2a2420", "#6b6258"], 350, 0.3);
  },
  doorway(g, w, h) {
    g.fillStyle = "#080606"; g.fillRect(0, 0, w, h);
    const dx = w * 0.5, dw = h * 0.36;
    g.fillStyle = "#16110c"; g.fillRect(dx - dw / 2, h * 0.1, dw, h * 0.85);
    const slit = g.createLinearGradient(dx + dw * 0.1, 0, dx + dw * 0.2, 0);
    slit.addColorStop(0, "rgba(160,140,100,0.5)"); slit.addColorStop(1, "rgba(160,140,100,0)");
    g.fillStyle = slit; g.fillRect(dx + dw * 0.08, h * 0.1, dw * 0.14, h * 0.85);
    hollowFace(g, dx + dw * 0.12, h * 0.32, h * 0.05, "#6f665a", 1.5);
    g.strokeStyle = "#5f574c"; g.lineWidth = h * 0.006;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(dx + dw * 0.07, h * (0.45 + i * 0.025)); g.lineTo(dx + dw * 0.17, h * (0.44 + i * 0.025)); g.stroke(); }
  },
};
const ORDER = ["icon", "corridor", "glass", "face", "triptych", "doorway"];

const scanlines = (g, w, h) => {
  g.fillStyle = "rgba(0,0,0,0.35)";
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
};

const HOLD = 1800, FADE = 600;

export const eyelid = {
  id: "eyelid",
  name: "Eyelid Hallucinations",
  subtitle: "Disturbing icons and horror scenes that won't leave when you close your eyes",
  init(w, h) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2);
    const items = ORDER.map((name) => {
      const [c, g] = canvas(W, H);
      SCENES[name](g, W, H);
      if (["corridor", "face", "doorway"].includes(name)) scanlines(g, W, H);
      return { name, c };
    });
    const [sc, sx] = canvas(Math.ceil(w / 6), Math.ceil(h / 6));
    return { items, sc, sx, born: performance.now() };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    const el = now - s.born, step = HOLD + FADE, idx = Math.floor(el / step), into = el % step;
    const cur = s.items[idx % s.items.length], nxt = s.items[(idx + 1) % s.items.length];
    window.__eyelidShown = idx + 1;
    window.__eyelidType = cur.name;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const f = into > HOLD ? (into - HOLD) / FADE : 0;
    ctx.save();
    ctx.filter = "saturate(50%) brightness(45%) blur(1.5px)";
    ctx.globalAlpha = 1;
    ctx.drawImage(cur.c, 0, 0, w, h);
    if (f > 0) { ctx.globalAlpha = f; ctx.drawImage(nxt.c, 0, 0, w, h); }
    ctx.restore();
    const img = s.sx.createImageData(s.sc.width, s.sc.height);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 60; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 40; }
    s.sx.putImageData(img, 0, 0);
    ctx.drawImage(s.sc, 0, 0, w, h);
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};
