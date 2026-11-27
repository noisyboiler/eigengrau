const rand = (a, b) => a + Math.random() * (b - a);

// fixed blotchy texture so the shake is visible (shifting fresh noise every frame looks still)
const texture = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w / 10);
  c.height = Math.ceil(h / 10);
  const cx = c.getContext("2d");
  const img = cx.createImageData(c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 10 + Math.random() * 30;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 3; img.data[i + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  return c;
};

export const parasomnia = {
  id: "parasomnia",
  name: "Parasomnia",
  subtitle: "The screen shakes and you can never sleep",
  init(w, h) {
    return { tex: texture(w, h), surge: 0, nextSurge: performance.now() + rand(2000, 6000) };
  },
  draw(ctx, w, h, t, s) {
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(s.tex, 0, 0, w, h);
    ctx.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.05})`;
    ctx.fillRect(0, 0, w, h);
    const now = performance.now();
    if (now > s.nextSurge) { s.surge = 1; s.nextSurge = now + rand(2500, 7000); }
    s.surge *= 0.97;
    const a = 6 + Math.sin(t * 0.7) * 3 + s.surge * 34;
    ctx.canvas.style.transform = `translate(${rand(-1, 1) * a}px, ${rand(-1, 1) * a * 0.8}px) rotate(${rand(-1, 1) * a * 0.03}deg)`;
    window.__parasomniaShake = a;
  },
};
