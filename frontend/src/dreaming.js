import { EFFECTS } from "@/effects";
import { api } from "@/auth";

// Round 215: Dreaming: freshly generated dreamscapes, with glimpses of other modes surfacing now and then
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ease = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const secs = (t) => t / 0.4;
// calm modes only: nothing that flashes, shakes the screen or plays its own events
const GLIMPSES = ["eigengrau", "dream", "eyelid", "sleepwalking", "milkyway", "morning", "stillwater", "hypnopompia", "openwindow", "kettle", "walk", "madeit"];

// Round 218: approved night notes (the public list only holds approved ones) surface inside glimpses
let NOTES = [];
const loadNotes = () => api("/notes").then((r) => (r.ok ? r.json() : [])).then((n) => { NOTES = n; }).catch(() => {});

const drawNote = (ctx, w, h, g, age, a) => {
  if (!g.note) return;
  const size = Math.max(16, Math.min(28, w / 45));
  ctx.save();
  ctx.font = `italic 300 ${size}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(220,210,255,0.5)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = `rgba(230,222,250,${0.42 * a})`;
  const x = w * g.nx + Math.sin(age * 0.08) * 20 + age * g.vx, y = h * g.ny - age * 1.2;
  const words = g.note.split(" "), lines = [];
  let line = "";
  words.forEach((wd) => { const t = line ? `${line} ${wd}` : wd; if (ctx.measureText(t).width > w * 0.7 && line) { lines.push(line); line = wd; } else line = t; });
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * 1.3));
  ctx.restore();
};

const scene = (w, h) => {
  const hue = rand(0, 360);
  const spread = pick([30, 60, 140, 180]);
  const pal = Array.from({ length: 4 }, (_, i) => hue + i * spread * rand(0.6, 1.1));
  return {
    pal,
    bg: [hue + rand(-20, 20), rand(20, 50), rand(4, 10)],
    blobs: Array.from({ length: Math.floor(rand(4, 10)) }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(0.12, 0.4) * Math.max(w, h), h: pick(pal), vx: rand(-12, 12), vy: rand(-8, 8), ph: rand(0, 9) })),
    veils: Array.from({ length: Math.floor(rand(0, 4)) }, () => ({ y: rand(0.2, 0.8) * h, amp: rand(20, 90), f: rand(0.002, 0.006), sp: rand(0.05, 0.2), h: pick(pal), th: rand(30, 120) })),
    motes: Array.from({ length: Math.floor(rand(0, 120)) }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(0.6, 2.4), vy: rand(-10, -2), vx: rand(-4, 4), ph: rand(0, 9) })),
    horizon: Math.random() < 0.4 ? { y: rand(0.55, 0.8) * h, h: pick(pal) } : null,
    len: rand(45, 75),
  };
};

const drawScene = (ctx, w, h, sec, sc, a) => {
  ctx.globalAlpha = a;
  ctx.fillStyle = `hsl(${sc.bg[0]}, ${sc.bg[1]}%, ${sc.bg[2]}%)`;
  ctx.fillRect(0, 0, w, h);
  if (sc.horizon) {
    const g = ctx.createLinearGradient(0, sc.horizon.y - h * 0.3, 0, h);
    g.addColorStop(0, "hsla(0,0%,0%,0)");
    g.addColorStop(0.5, `hsla(${sc.horizon.h}, 50%, 30%, 0.35)`);
    g.addColorStop(1, `hsla(${sc.horizon.h}, 40%, 8%, 0.6)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = "lighter";
  sc.blobs.forEach((b) => {
    const x = ((b.x + b.vx * sec) % (w + b.r * 2) + w + b.r * 2) % (w + b.r * 2) - b.r;
    const y = b.y + b.vy * Math.sin(sec * 0.05 + b.ph) * 10;
    const r = b.r * (1 + 0.15 * Math.sin(sec * 0.2 + b.ph));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `hsla(${b.h}, 70%, 50%, 0.22)`);
    g.addColorStop(1, "hsla(0,0%,0%,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  sc.veils.forEach((v) => {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, v.y + Math.sin(x * v.f + sec * v.sp) * v.amp + Math.sin(x * v.f * 0.37 - sec * v.sp * 0.6) * v.amp * 0.6);
    ctx.strokeStyle = `hsla(${v.h}, 60%, 60%, 0.08)`;
    ctx.lineWidth = v.th;
    ctx.stroke();
  });
  sc.motes.forEach((m) => {
    const x = ((m.x + m.vx * sec) % w + w) % w, y = ((m.y + m.vy * sec) % h + h) % h;
    ctx.fillStyle = `hsla(${sc.pal[0]}, 60%, 80%, ${0.25 + 0.2 * Math.sin(sec * 0.7 + m.ph)})`;
    ctx.beginPath(); ctx.arc(x, y, m.r, 0, 7); ctx.fill();
  });
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
};

export const dreaming = {
  id: "dreaming",
  name: "Dreaming",
  subtitle: "Asleep: dreamscapes made new each time, with glimpses of other modes",
  init(w, h) {
    const off = Object.assign(document.createElement("canvas"), { width: Math.ceil(w / 2), height: Math.ceil(h / 2) });
    window.__dreamGlimpse = null;
    window.__dreamNote = null;
    loadNotes();
    return { cur: scene(w, h), prev: null, at: 0, glimpse: null, nextGlimpse: rand(25, 50), off, octx: off.getContext("2d") };
  },
  draw(ctx, w, h, t, s, p, k) {
    const sec = secs(t);
    if (sec - s.at > s.cur.len) { s.prev = s.cur; s.cur = scene(w, h); s.at = sec; window.__dreamScenes = (window.__dreamScenes || 0) + 1; }
    const fade = ease((sec - s.at) / 12);
    if (s.prev && fade < 1) drawScene(ctx, w, h, sec, s.prev, 1);
    drawScene(ctx, w, h, sec, s.cur, s.prev ? fade : 1);
    // a glimpse of another mode surfaces, lingers, then sinks back
    if (!s.glimpse && sec > s.nextGlimpse) {
      const fx = EFFECTS.find((e) => e.id === pick(GLIMPSES));
      // about two glimpses in three carry a faint note
      const note = NOTES.length && Math.random() < (window.__dreamNoteChance ?? 0.67) ? pick(NOTES).text : null;
      try {
        s.glimpse = { fx, st: fx.init(s.off.width, s.off.height), start: sec, t0: t, len: rand(14, 24), note, nx: rand(0.35, 0.65), ny: rand(0.3, 0.65), vx: rand(-1.5, 1.5) };
        window.__dreamGlimpse = fx.id;
        window.__dreamNote = note;
      } catch { s.nextGlimpse = sec + 10; }
    }
    if (s.glimpse) {
      const g = s.glimpse, age = sec - g.start;
      const a = 0.55 * Math.min(ease(age / 5), ease((g.len - age) / 5));
      try { g.fx.draw(s.octx, s.off.width, s.off.height, t - g.t0, g.st, 0, k, s.octx); } catch { g.len = 0; }
      ctx.globalAlpha = a;
      ctx.drawImage(s.off, 0, 0, w, h);
      ctx.globalAlpha = 1;
      drawNote(ctx, w, h, g, age, Math.min(ease((age - 2) / 6), ease((g.len - age - 1) / 6)));
      if (age >= g.len) { s.glimpse = null; window.__dreamGlimpse = null; window.__dreamNote = null; s.nextGlimpse = sec + rand(30, 70); s.octx.clearRect(0, 0, s.off.width, s.off.height); }
    }
  },
};
