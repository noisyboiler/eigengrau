// original generated detailed religious art (icons, altarpieces, frescoes, mosaics, glass)
const NAMES = ["icon", "altarpiece", "fresco", "manuscript", "cathedral", "glass", "mosaic", "procession"];
const SRCS = NAMES.map((_, i) => `${process.env.PUBLIC_URL}/eyelid/rel${i + 1}.jpg`);

const canvas = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  return [c, c.getContext("2d")];
};

// cover the screen, zoomed slightly so painted frames and borders fall off the edges
const cover = (ctx, img, w, h) => {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * 1.12;
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
};

const HOLD = 1800, FADE = 600;

export const eyelid = {
  id: "eyelid",
  name: "Eyelid Hallucinations",
  subtitle: "Detailed religious art that won't leave when you close your eyes",
  init(w, h) {
    const items = SRCS.map((src, i) => {
      const img = new Image();
      img.src = src;
      return { name: NAMES[i], img };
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
    ctx.filter = "saturate(50%) brightness(45%) blur(0.6px)";
    if (cur.img.complete && cur.img.naturalWidth) cover(ctx, cur.img, w, h);
    if (f > 0 && nxt.img.complete && nxt.img.naturalWidth) { ctx.globalAlpha = f; cover(ctx, nxt.img, w, h); }
    ctx.restore();
    const img = s.sx.createImageData(s.sc.width, s.sc.height);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 60; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 30; }
    s.sx.putImageData(img, 0, 0);
    ctx.drawImage(s.sc, 0, 0, w, h);
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};
