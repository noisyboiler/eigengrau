const rand = (a, b) => a + Math.random() * (b - a);

export const parasomnia = {
  id: "parasomnia",
  name: "Parasomnia",
  subtitle: "The screen shakes and you can never sleep",
  init(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w / 4);
    c.height = Math.ceil(h / 4);
    return { c, cx: c.getContext("2d"), surge: 0, nextSurge: performance.now() + rand(2000, 6000) };
  },
  draw(ctx, w, h, t, s) {
    const { c, cx } = s;
    const img = cx.createImageData(c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 14 + Math.random() * 8;
      d[i] = v; d[i + 1] = v; d[i + 2] = v + 2; d[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(c, 0, 0, w, h);
    const now = performance.now();
    if (now > s.nextSurge) { s.surge = 1; s.nextSurge = now + rand(2500, 7000); }
    s.surge *= 0.97;
    const a = 6 + Math.sin(t * 0.7) * 3 + s.surge * 34;
    ctx.canvas.style.transform = `translate(${rand(-1, 1) * a}px, ${rand(-1, 1) * a * 0.8}px) rotate(${rand(-1, 1) * a * 0.03}deg) scale(1.1)`;
    window.__parasomniaShake = a;
  },
};
