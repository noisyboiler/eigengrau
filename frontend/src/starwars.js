const rand = (a, b) => a + Math.random() * (b - a);
const CRUISE = 12, JUMP = 5;

const star = (w, h, z = rand(0.05, 1)) => ({ x: rand(-1, 1) * w, y: rand(-1, 1) * h, z, hue: rand(190, 230) });

export const starwars = {
  id: "starwars",
  name: "star wars",
  subtitle: "A deep starfield, then the jump to hyperspace",
  init(w, h) {
    return {
      stars: Array.from({ length: 900 }, () => star(w, h)),
      dust: Array.from({ length: 500 }, () => [rand(0, w), rand(0, h), rand(0.2, 0.7)]),
      born: performance.now(),
    };
  },
  draw(ctx, w, h, t, s, p, k) {
    const clock = ((performance.now() - s.born) / 1000) % (CRUISE + JUMP);
    const j = Math.max(0, clock - CRUISE);
    const warp = Math.sin((j / JUMP) * Math.PI) ** 2;
    window.__starWarp = warp;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#02030a";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#dfe8ff";
    s.dust.forEach(([x, y, a]) => { ctx.globalAlpha = a * (1 - warp); ctx.fillRect(x, y, 1.2, 1.2); });
    ctx.globalAlpha = 1;
    const cx = w / 2, cy = h / 2;
    const speed = (0.0015 + warp * 0.028) * k;
    ctx.lineCap = "round";
    s.stars.forEach((st, i) => {
      st.z -= speed;
      if (st.z <= 0.03) { s.stars[i] = star(w, h, 1); return; }
      const x = cx + (st.x / st.z) * 0.5, y = cy + (st.y / st.z) * 0.5;
      if (x < -50 || x > w + 50 || y < -50 || y > h + 50) { s.stars[i] = star(w, h, 1); return; }
      const tz = st.z + 0.004 + warp * 0.25;
      const x0 = cx + (st.x / tz) * 0.5, y0 = cy + (st.y / tz) * 0.5;
      const a = Math.min(1, (1.05 - st.z) * 1.4);
      ctx.strokeStyle = `hsla(${st.hue},${30 + warp * 50}%,${85 - warp * 5}%,${a})`;
      ctx.lineWidth = 0.8 + (1 - st.z) * 1.8;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
    });
  },
};
