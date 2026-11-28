const rand = (a, b) => a + Math.random() * (b - a);

// layers of pale night mist and soft drifting lights, all creeping very slowly left to right
const wisp = (w, h, x) => {
  const depth = Math.random();
  return { x: x ?? rand(-0.2 * w, w), y: rand(0.15, 0.9) * h, rx: rand(0.18, 0.45) * w * (0.6 + depth), ry: rand(0.04, 0.12) * h,
    sp: 0.04 + depth * 0.12, a: rand(0.03, 0.08), ph: rand(0, 10) };
};
const mote = (w, h, x) => ({ x: x ?? rand(0, w), y: rand(0.2, 0.85) * h, r: rand(1.2, 3), sp: rand(0.08, 0.2), ph: rand(0, 10) });

export const sleepwalking = {
  id: "sleepwalking",
  name: "Sleepwalking",
  subtitle: "Somnambulism: drifting slowly through the dark, not quite awake",
  init(w, h) {
    return { wisps: Array.from({ length: 14 }, () => wisp(w, h)), motes: Array.from({ length: 40 }, () => mote(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#07080d";
    ctx.fillRect(0, 0, w, h);
    s.wisps.forEach((d, i) => {
      d.x += d.sp * k;
      if (d.x - d.rx > w) { s.wisps[i] = wisp(w, h, -d.rx); return; }
      const y = d.y + Math.sin(t * 0.08 + d.ph) * h * 0.02;
      const g = ctx.createRadialGradient(d.x, y, 0, d.x, y, d.rx);
      g.addColorStop(0, `rgba(150, 160, 190, ${d.a})`);
      g.addColorStop(1, "rgba(150, 160, 190, 0)");
      ctx.save();
      ctx.translate(d.x, y);
      ctx.scale(1, d.ry / d.rx);
      ctx.translate(-d.x, -y);
      ctx.fillStyle = g;
      ctx.fillRect(d.x - d.rx, y - d.rx, d.rx * 2, d.rx * 2);
      ctx.restore();
    });
    s.motes.forEach((m, i) => {
      m.x += m.sp * k;
      if (m.x > w + 10) { s.motes[i] = mote(w, h, -10); return; }
      const glowA = 0.18 + 0.12 * Math.sin(t * 0.4 + m.ph);
      ctx.fillStyle = `rgba(205, 210, 235, ${glowA})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y + Math.sin(t * 0.2 + m.ph) * 6, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
  },
};
