const GROW_S = 45;

export const phosphenes = {
  id: "phosphenes",
  name: "Phosphenes",
  subtitle: "Curtains closed, eyes closed, it feels like daylight, but it is the dead of night",
  init() {
    return { el: 0, last: performance.now() };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    s.el += Math.min(100, now - s.last);
    s.last = now;
    const g01 = Math.min(1, s.el / (GROW_S * 1000));
    const grow = g01 * g01 * (3 - 2 * g01);
    window.__phosGrow = grow;
    const R = Math.hypot(w, h) / 2;
    const r = R * (0.08 + grow * 0.92) * (1 + Math.sin(t * 0.25) * 0.015);
    const x = w / 2 + Math.sin(t * 0.07) * w * 0.01, y = h / 2 + Math.cos(t * 0.05) * h * 0.01;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#0b0a0d";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(226,218,204,1)");
    g.addColorStop(0.35, "rgba(212,196,180,0.95)");
    g.addColorStop(0.65, `hsla(${18 + Math.sin(t * 0.03) * 6}, 22%, 60%, 0.78)`);
    g.addColorStop(0.88, "hsla(355, 14%, 34%, 0.35)");
    g.addColorStop(1, "rgba(11,10,13,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  },
};
