const rand = (a, b) => a + Math.random() * (b - a);

const dot = (w, h) => ({ x: rand(0, w), y: rand(0, h), a: rand(0, Math.PI * 2), r: rand(1.6, 4.4), sp: rand(0.2, 0.7), ph: rand(0, 10), life: rand(0, 1) });

export const pruritus = {
  id: "pruritus",
  name: "Nocturnal Pruritus",
  subtitle: "Night-time itching: tiny dots wriggling under the skin of the dark",
  init(w, h) {
    return { dots: Array.from({ length: Math.round((w * h) / 4500) }, () => dot(w, h)) };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#0c0a0b";
    ctx.fillRect(0, 0, w, h);
    s.dots.forEach((d, i) => {
      d.a += Math.sin(t * 6 + d.ph) * 0.5 + rand(-0.4, 0.4);
      d.x += Math.cos(d.a) * d.sp * k;
      d.y += Math.sin(d.a) * d.sp * k;
      d.life += 0.002 * k;
      if (d.life > 1 || d.x < -10 || d.x > w + 10 || d.y < -10 || d.y > h + 10) { s.dots[i] = { ...dot(w, h), life: 0 }; return; }
      const fade = Math.sin(d.life * Math.PI);
      const wig = Math.sin(t * 9 + d.ph) * 1.6;
      ctx.fillStyle = `rgba(${170 + d.ph * 5}, ${110 + d.ph * 3}, 105, ${0.35 * fade})`;
      ctx.beginPath();
      ctx.ellipse(d.x + wig, d.y - wig * 0.5, d.r * 1.4, d.r * 0.8, d.a, 0, Math.PI * 2);
      ctx.fill();
    });
  },
};
