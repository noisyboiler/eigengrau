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
    return { tex: texture(w, h), surge: 0, nextSurge: performance.now() + rand(2000, 6000), ev: null, nextEv: performance.now() + rand(6000, 12000) / (window.__paraSpeed || 1) };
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
    // now and then: a fall (the world rushes up past you, then a hard catch) or a trip (pitching forward, then stumbling straight)
    if (!s.ev && now > s.nextEv) {
      s.ev = { kind: Math.random() < 0.5 ? "fall" : "trip", at: now, dir: Math.random() < 0.5 ? -1 : 1 };
      window.__parasomniaEvent = s.ev.kind;
      window.__parasomniaEvents = [...(window.__parasomniaEvents || []), s.ev.kind].slice(-20);
    }
    let dy = 0, rot = 0, sc = 1;
    if (s.ev) {
      const e = (now - s.ev.at) / 1000;
      if (s.ev.kind === "fall") {
        if (e < 1.3) { const k = e / 1.3; dy = -h * 0.28 * k * k; sc = 1 + 0.16 * k * k; rot = s.ev.dir * 2 * k; }
        else if (e < 2.4) { const k = (e - 1.3) / 1.1; const back = Math.exp(-5 * k) * Math.cos(k * 9); dy = -h * 0.28 * back; sc = 1 + 0.16 * Math.max(0, back); rot = s.ev.dir * 2 * back; }
        else s.ev = null;
      } else {
        if (e < 0.22) { const k = e / 0.22; dy = h * 0.09 * k; rot = s.ev.dir * 9 * k; sc = 1 + 0.06 * k; }
        else if (e < 1.6) { const k = (e - 0.22) / 1.38; const wob = Math.exp(-4 * k) * Math.cos(k * 14); dy = h * 0.09 * wob; rot = s.ev.dir * 9 * wob; sc = 1 + 0.06 * Math.abs(wob); }
        else s.ev = null;
      }
      if (!s.ev) { s.nextEv = now + rand(8000, 20000) / (window.__paraSpeed || 1); window.__parasomniaEvent = null; }
    }
    const tx = rand(-1, 1) * a, ty = rand(-1, 1) * a * 0.8 + dy, r = rand(-1, 1) * a * 0.03 + rot;
    // scale just enough each frame that the moved, rotated canvas still covers the whole screen, so no edge ever shows
    const rr = Math.abs(r) * Math.PI / 180, c = Math.cos(rr), sn = Math.sin(rr);
    const need = Math.max((w * c + h * sn + 2 * Math.abs(tx)) / w, (h * c + w * sn + 2 * Math.abs(ty)) / h);
    sc = Math.max(sc, need) * 1.02;
    ctx.canvas.style.transform = `translate(${tx}px, ${ty}px) rotate(${r}deg) scale(${sc})`;
    window.__parasomniaShake = a;
  },
};
