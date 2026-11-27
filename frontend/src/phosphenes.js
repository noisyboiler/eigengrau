const GROW_S = 45;
const SCALE = 6;
const grid = (gw, gh) => ({ gw, gh, v: Array.from({ length: gw * gh }, () => Math.random()) });
const sm = (f) => f * f * (3 - 2 * f);
// smooth value noise, wraps around the grid
const noise = (g, x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
  const at = (a, b) => g.v[(((b % g.gh) + g.gh) % g.gh) * g.gw + (((a % g.gw) + g.gw) % g.gw)];
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
  const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
  return top + (bot - top) * fy;
};

export const phosphenes = {
  id: "phosphenes",
  name: "Phosphenes",
  subtitle: "Curtains closed, eyes closed, it feels like daylight, but it is the dead of night",
  init(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w / SCALE);
    c.height = Math.ceil(h / SCALE);
    return { c, cx: c.getContext("2d"), el: 0, last: performance.now(), big: grid(4, 3) };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    s.el += Math.min(100, now - s.last);
    s.last = now;
    const g01 = Math.min(1, s.el / (GROW_S * 1000));
    const grow = g01 * g01 * (3 - 2 * g01);
    window.__phosGrow = grow;
    const { c, cx } = s;
    const cw = c.width, ch = c.height;
    const img = cx.createImageData(cw, ch);
    const d = img.data;
    const rr = 0.22 + grow * 1.05;
    const wash = 0.1 * grow;
    for (let y = 0; y < ch; y++) {
      const ny = (y / ch - 0.5) * 2;
      for (let x = 0; x < cw; x++) {
        const nx = (x / cw - 0.5) * 2;
        const u = x / cw;
        // daylight through closed eyelids: smooth warm glow, gently uneven, brighter above, dimmer at the lids' edges
        const v = y / ch;
        const swell = 0.84 + 0.2 * noise(s.big, u * 3 + t * 0.006, v * 2.2 - t * 0.004);
        const dist = (nx * nx) / 1.25 + ny * ny * 1.15;
        const fall = Math.exp(-dist / (rr * rr) * 1.6);
        const lids = 1 - 0.18 * ny - 0.12 * ny * ny;
        const I = Math.min(1, (fall * 0.75 + wash) * swell * lids);
        const i = (y * cw + x) * 4;
        d[i] = 14 + I * 235;
        d[i + 1] = 8 + Math.pow(I, 1.9) * 152;
        d[i + 2] = 12 + Math.pow(I, 2.4) * 112;
        d[i + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(c, 0, 0, w, h);
  },
};
