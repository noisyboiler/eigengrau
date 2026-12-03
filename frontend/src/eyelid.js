// original generated detailed religious art: saints and stern faces, angels and many-eyed beings, cathedrals, candles and glass
const NAMES = ["icon", "altarpiece", "fresco", "manuscript", "cathedral", "glass", "mosaic", "procession",
  "madonna", "bishops", "night-angel", "hermit", "angel-choir", "candle-nave", "seraphim", "cloister",
  "archangel", "saints-glass", "ecstasy", "tomb",
  "elder-saint", "veiled-saint", "pilgrims", "eyed-cherub", "lily-angel", "angel-ring", "rose-window", "lantern-glass", "votive-altar", "candle-procession",
  // Round 249: 20 more, 50 in all
  "annunciation", "nativity", "scribe-icon", "dove-dome", "monk-library", "iconostasis", "jacobs-ladder", "magi", "francis-birds", "river-baptism",
  "transfiguration", "chapel-vigil", "abbess", "heavenly-court", "sleeping-apostles", "starry-vault", "triptych", "golden-wheels", "jerome-lion", "choirbook"];
const IMAGES = NAMES.map((name, i) => ({ name, src: `${process.env.PUBLIC_URL}/eyelid/rel${i + 1}.jpg`, img: null }));
const ready = (it) => it.img?.complete && it.img.naturalWidth > 0;

// one at a time so each painting finishes quickly instead of all sharing the bandwidth
let queue = [], loading = false;
const pump = () => {
  if (loading) return;
  const it = queue.shift();
  if (!it) return;
  if (it.img) { pump(); return; }
  loading = true;
  it.img = new Image();
  it.img.decoding = "async";
  const done = () => { loading = false; pump(); };
  it.img.onload = done;
  it.img.onerror = done;
  it.img.src = it.src;
};
const loadFrom = (start) => {
  queue = IMAGES.map((_, i) => IMAGES[(start + i) % IMAGES.length]).filter((it) => !it.img);
  pump();
};

const canvas = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  return [c, c.getContext("2d")];
};

// cover the screen, zoomed slightly so painted frames and borders fall off the edges
const cover = (ctx, img, w, h, zoom = 1.12) => {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
};

// 23s per painting (Round 251), with a long melt into the next
const HOLD = 19500, FADE = 3500; // Round 251: each painting stays 23s (was 10s)
// each painting sinks slowly closer across its whole time on screen (fade in, hold, fade out)
const LIFE = HOLD + FADE * 2;
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const zoomAt = (age) => 1.12 + 0.14 * ease(age / LIFE);

export const eyelid = {
  id: "eyelid",
  name: "Eyelid Hallucinations",
  subtitle: "Detailed religious art that won't leave when you close your eyes",
  init(w, h) {
    // start on a painting that's already here if possible, otherwise fetch a random one first
    const have = IMAGES.map((it, i) => (ready(it) ? i : -1)).filter((i) => i >= 0);
    const off = have.length ? have[Math.floor(Math.random() * have.length)] : Math.floor(Math.random() * IMAGES.length);
    loadFrom(off);
    const items = IMAGES.map((_, i) => IMAGES[(i + off) % IMAGES.length]);
    const [sc, sx] = canvas(Math.ceil(w / 6), Math.ceil(h / 6));
    return { items, sc, sx, born: null, slot: -1, cur: null, nxt: null };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    if (s.born === null) {
      if (!ready(s.items[0])) return;
      s.born = now;
    }
    const el = now - s.born, step = HOLD + FADE, idx = Math.floor(el / step), into = el % step;
    // each slot's painting is fixed when it begins, so a late download never cuts in mid-hold
    if (idx !== s.slot) {
      const next = s.nxt || s.cur || s.items[0];
      // a painting held over (next not loaded) keeps sinking instead of jumping back
      s.base = idx === 0 ? 0 : next === s.cur ? (s.base || 0) + HOLD + FADE : FADE;
      s.cur = next;
      s.nxt = null;
      s.slot = idx;
    }
    const f = into > HOLD ? (into - HOLD) / FADE : 0;
    if (f > 0 && !s.nxt) {
      const want = s.items[(idx + 1) % s.items.length];
      s.nxt = ready(want) ? want : s.cur;
    }
    window.__eyelidShown = idx + 1;
    window.__eyelidType = s.cur.name;
    ctx.save();
    ctx.globalAlpha = Math.min(1, el / FADE);
    ctx.filter = "saturate(50%) brightness(45%) blur(0.6px)";
    cover(ctx, s.cur.img, w, h, zoomAt(into + s.base));
    window.__eyelidZoom = zoomAt(into + s.base);
    if (f > 0 && s.nxt !== s.cur) { ctx.globalAlpha = ease(f); cover(ctx, s.nxt.img, w, h, zoomAt(into - HOLD)); }
    ctx.restore();
    const img = s.grain || (s.grain = s.sx.createImageData(s.sc.width, s.sc.height));
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 60; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 30; }
    s.sx.putImageData(img, 0, 0);
    ctx.drawImage(s.sc, 0, 0, w, h);
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.75)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    // Round 250: each painting's name surfaces faintly as it blends in, then fades before the next
    const out = 1 - ease((into - (idx === 0 ? 3000 : 2500)) / 1800);
    const nameA = f > 0 && s.nxt !== s.cur ? ease(f) : idx === 0 ? Math.min(ease(into / FADE), out) : out;
    const label = f > 0 && s.nxt !== s.cur ? s.nxt.name : s.cur.name;
    if (nameA > 0.01) {
      ctx.save();
      ctx.font = `300 ${w <= 640 ? 11 : 12}px Aptos, "Aptos Display", Figtree, "Segoe UI", sans-serif`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0.3em";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = `rgba(236,226,206,${(0.38 * nameA).toFixed(3)})`;
      ctx.fillText(label.replace(/-/g, " "), w - (w <= 640 ? 16 : 40), Math.round(h * 0.58));
      ctx.restore();
      window.__eyelidLabel = label;
      window.__eyelidLabelA = nameA;
    }
  },
};

// warm the cache quietly once the site has settled, so the mode opens with paintings ready
if (typeof window !== "undefined") {
  const warm = () => { if (!queue.length && !loading) loadFrom(Math.floor(Math.random() * IMAGES.length)); };
  const later = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(warm), 3000);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}
