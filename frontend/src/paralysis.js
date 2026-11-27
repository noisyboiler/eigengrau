const rand = (a, b) => a + Math.random() * (b - a);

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

export const paralysis = {
  id: "paralysis",
  name: "Sleep Paralysis",
  subtitle: "Half awake in REM, unable to move, something standing in the dark",
  init(w, h) {
    const c = Object.assign(document.createElement("canvas"), { width: Math.ceil(w / 5), height: Math.ceil(h / 5) });
    const eye = { x: w / 2, y: h * 0.45, fx: w / 2, fy: h * 0.45, tx: w / 2, ty: h * 0.45, at: 0, next: 0 };
    return { c, cx: c.getContext("2d"), eye, side: Math.random() < 0.5 ? 0.16 : 0.84, born: performance.now() };
  },
  draw(ctx, w, h, t, s) {
    const now = performance.now();
    ctx.globalCompositeOperation = "source-over";
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#151019");
    bg.addColorStop(1, "#0a070d");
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

    const cycle = ((now - s.born) / 1000) % 46;
    const presence = Math.max(0, Math.sin((cycle / 46) * Math.PI)) ** 2;
    if (cycle < 0.05) s.side = Math.random() < 0.5 ? 0.16 : 0.84;
    window.__paralysisFigure = presence;
    figure(ctx, w * s.side + Math.sin(t * 0.2) * 6, h * 0.92, h * 0.85 * (0.85 + presence * 0.15), 0.25 + presence * 0.6, (s.side < 0.5 ? 0.04 : -0.04) * (1 + presence));

    const e = s.eye;
    if (now > e.next) {
      e.fx = e.x; e.fy = e.y;
      e.tx = w / 2 + rand(-w * 0.22, w * 0.22);
      e.ty = h * 0.45 + rand(-h * 0.06, h * 0.06);
      e.at = now;
      e.next = now + rand(380, 1300);
      window.__remSaccades = (window.__remSaccades || 0) + 1;
    }
    const k = Math.min(1, (now - e.at) / 90);
    e.x = e.fx + (e.tx - e.fx) * k;
    e.y = e.fy + (e.ty - e.fy) * k;
    ctx.globalCompositeOperation = "lighter";
    [-1, 1].forEach((d) => {
      const x = e.x + d * w * 0.06, r = Math.min(w, h) * 0.07;
      const g = ctx.createRadialGradient(x, e.y, 0, x, e.y, r);
      g.addColorStop(0, "rgba(150,120,160,0.09)");
      g.addColorStop(1, "rgba(150,120,160,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, e.y - r, r * 2, r * 2);
    });
    ctx.globalCompositeOperation = "source-over";
    const close = 0.55 + 0.12 * Math.sin(t * 0.5) + presence * 0.12;
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (0.62 - close * 0.4), w / 2, h / 2, Math.max(w, h) * 0.72);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, `rgba(0,0,0,${0.55 + close * 0.35})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};
