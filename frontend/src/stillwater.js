const ease = (x) => x * x * (3 - 2 * x);

// Round 186: a slow sunrise over still water, the sun's path laid across the surface
export const stillwater = {
  id: "stillwater",
  name: "still water",
  subtitle: "Morning: a slow sunrise over still water",
  init() {
    return {};
  },
  draw(ctx, w, h, t) {
    const b = ease(Math.min(1, t / 24));
    const hz = h * 0.6;
    ctx.globalCompositeOperation = "source-over";
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, `hsl(215, ${35 + 20 * b}%, ${10 + 38 * b}%)`);
    sky.addColorStop(0.7, `hsl(25, ${45 + 30 * b}%, ${16 + 44 * b}%)`);
    sky.addColorStop(1, `hsl(32, ${60 + 30 * b}%, ${22 + 46 * b}%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hz);
    const water = ctx.createLinearGradient(0, hz, 0, h);
    water.addColorStop(0, `hsl(28, ${40 + 25 * b}%, ${14 + 30 * b}%)`);
    water.addColorStop(1, `hsl(220, ${30 + 10 * b}%, ${5 + 14 * b}%)`);
    ctx.fillStyle = water;
    ctx.fillRect(0, hz, w, h - hz);
    const sx = w * 0.5;
    const sy = hz + h * 0.05 - b * h * 0.19;
    const R = Math.max(w, h) * 0.55;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, hz);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
    sun.addColorStop(0, `rgba(255, 244, 214, ${0.85 * b})`);
    sun.addColorStop(0.05, `rgba(255, 214, 150, ${0.65 * b})`);
    sun.addColorStop(0.35, `rgba(255, 170, 100, ${0.2 * b})`);
    sun.addColorStop(1, "rgba(255, 170, 100, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, hz);
    ctx.restore();
    // the sun's path on the water: soft horizontal streaks that sway very gently
    ctx.globalCompositeOperation = "lighter";
    for (let y = hz + 2; y < h; y += 4) {
      const d = (y - hz) / (h - hz);
      const half = w * (0.03 + d * 0.16) * (0.7 + 0.3 * Math.sin(y * 0.09 + t * 0.6));
      const off = Math.sin(y * 0.05 - t * 0.4) * w * 0.006;
      ctx.fillStyle = `rgba(255, 214, 160, ${0.16 * b * (1 - d) ** 1.4})`;
      ctx.fillRect(sx - half + off, y, half * 2, 1.5);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `rgba(255, 220, 180, ${0.08 + 0.12 * b})`;
    ctx.fillRect(0, hz, w, 1);
  },
};
