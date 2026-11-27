const rand = (a, b) => a + Math.random() * (b - a);
const INHALE = 4, BREATH = 10;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

const sky = (size) => {
  const c = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const g = c.getContext("2d");
  const m = size / 2;
  g.fillStyle = "#04050c";
  g.fillRect(0, 0, size, size);
  g.translate(m, m);
  g.rotate(-0.45);
  g.globalCompositeOperation = "lighter";
  const haze = [[220, 30, 70], [265, 35, 60], [30, 45, 65], [200, 25, 75]];
  for (let i = 0; i < 260; i++) {
    const x = rand(-m, m), y = gauss() * size * 0.09, r = rand(size * 0.03, size * 0.11);
    const [hu, sa, li] = haze[i % haze.length];
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `hsla(${hu},${sa}%,${li}%,0.05)`);
    grd.addColorStop(1, `hsla(${hu},${sa}%,${li}%,0)`);
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 140; i++) {
    const x = rand(-m, m), y = gauss() * size * 0.025, r = rand(size * 0.01, size * 0.035);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, "rgba(4,4,10,0.18)");
    grd.addColorStop(1, "rgba(4,4,10,0)");
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9000; i++) {
    const inBand = Math.random() < 0.7;
    const x = rand(-m, m), y = inBand ? gauss() * size * 0.11 : rand(-m, m);
    g.fillStyle = `rgba(${Math.floor(rand(200, 255))},${Math.floor(rand(210, 240))},255,${rand(0.15, 0.7)})`;
    g.fillRect(x, y, rand(0.6, 1.6), rand(0.6, 1.6));
  }
  return c;
};

export const milkyway = {
  id: "milkyway",
  name: "Now Sleep",
  subtitle: "A soft river of stars that swells and fades to guide slow, calm breathing",
  init(w, h) {
    const size = Math.ceil(Math.hypot(w, h)) + 40;
    const stars = Array.from({ length: 140 }, () => ({
      x: rand(0, w), y: rand(0, h), r: rand(0.6, 1.8), ph: rand(0, Math.PI * 2), sp: rand(0.15, 0.5),
    }));
    const clumps = Array.from({ length: 7 }, (_, i) => ({ u: (i + 0.5) / 7, ph: rand(0, 6.28), hue: [220, 265, 30, 200][i % 4] }));
    return { bg: sky(size), size, stars, clumps, born: performance.now() };
  },
  draw(ctx, w, h, t, s) {
    const ph = ((performance.now() - s.born) / 1000) % BREATH;
    const breath = ph < INHALE ? 0.5 - 0.5 * Math.cos((ph / INHALE) * Math.PI) : 0.5 + 0.5 * Math.cos(((ph - INHALE) / (BREATH - INHALE)) * Math.PI);
    window.__breath = breath;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#04050c";
    ctx.fillRect(0, 0, w, h);
    const ox = (s.size - w) / 2, oy = (s.size - h) / 2;
    const n = 48, sw = Math.ceil(w / n);
    const bend = (u) => h * (0.07 * Math.sin(u * 2.3 + t * 0.11) + 0.045 * Math.sin(u * 5.2 - t * 0.07 + 1.3));
    ctx.globalAlpha = 0.55 + breath * 0.45;
    for (let i = 0; i < n; i++) {
      const dy = bend(i / n);
      ctx.drawImage(s.bg, ox + i * sw, oy - dy, sw + 1, h, i * sw, 0, sw + 1, h);
    }
    ctx.globalAlpha = 1;
    window.__milkyBend = bend(0.5);
    ctx.globalCompositeOperation = "lighter";
    s.clumps.forEach((c) => {
      const x = c.u * w, y = h / 2 - (c.u - 0.5) * w * Math.tan(0.45) + bend(c.u);
      const r = Math.min(w, h) * (0.16 + 0.07 * Math.sin(t * 0.09 + c.ph));
      const a = 0.05 + 0.03 * Math.sin(t * 0.13 + c.ph * 2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `hsla(${c.hue},35%,65%,${a})`);
      g.addColorStop(1, `hsla(${c.hue},35%,65%,0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    s.stars.forEach((st) => {
      const a = (0.25 + 0.15 * Math.sin(t * st.sp + st.ph)) * (0.4 + breath * 0.9);
      ctx.fillStyle = `rgba(235,240,255,${a})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r * (0.7 + breath * 1.1), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
  },
};
