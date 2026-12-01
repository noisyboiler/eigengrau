// Round 201: seven more morning modes, each answering the night side
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const secs = (t) => t / 0.4;

const room = (ctx, w, h, a, col = "220,210,190") => {
  ctx.strokeStyle = `rgba(${col},${a})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(w * 0.58, h * 0.18, w * 0.24, h * 0.34);
  ctx.moveTo(w * 0.7, h * 0.18); ctx.lineTo(w * 0.7, h * 0.52);
  ctx.moveTo(w * 0.58, h * 0.35); ctx.lineTo(w * 0.82, h * 0.35);
  ctx.rect(w * 0.1, h * 0.2, w * 0.13, h * 0.62);
  ctx.moveTo(w * 0.2, h * 0.52); ctx.arc(w * 0.2, h * 0.52, 3, 0, 7);
  ctx.moveTo(0, h * 0.82); ctx.lineTo(w, h * 0.82);
  ctx.rect(w * 0.3, h * 0.66, w * 0.42, h * 0.16);
  ctx.moveTo(w * 0.3, h * 0.66); ctx.lineTo(w * 0.3, h * 0.58); ctx.lineTo(w * 0.4, h * 0.58); ctx.lineTo(w * 0.4, h * 0.66);
  ctx.stroke();
};

export const hypnopompia = {
  id: "hypnopompia",
  name: "Hypnopompia",
  subtitle: "Morning: dream shapes dissolve into a real room",
  init(w, h) {
    return { blobs: Array.from({ length: 9 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(80, 220), hue: rand(180, 320), ph: rand(0, 9) })) };
  },
  draw(ctx, w, h, t, s) {
    const b = ease(secs(t) / 75);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `hsl(30, ${10 + 15 * b}%, ${6 + 22 * b}%)`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    s.blobs.forEach((o) => {
      const x = o.x + Math.sin(t * 0.3 + o.ph) * 60, y = o.y + Math.cos(t * 0.25 + o.ph) * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, o.r * (1 + b));
      g.addColorStop(0, `hsla(${o.hue}, 60%, 55%, ${0.35 * (1 - b)})`);
      g.addColorStop(1, "hsla(0,0%,0%,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - o.r * 2, y - o.r * 2, o.r * 4, o.r * 4);
    });
    ctx.globalCompositeOperation = "source-over";
    const lg = ctx.createLinearGradient(w * 0.58, 0, w * 0.82, 0);
    lg.addColorStop(0, `rgba(255,236,200,${0.22 * b})`);
    lg.addColorStop(1, `rgba(255,214,170,${0.12 * b})`);
    ctx.fillStyle = lg;
    ctx.fillRect(w * 0.58, h * 0.18, w * 0.24, h * 0.34);
    room(ctx, w, h, 0.05 + 0.6 * b);
  },
};

export const inertia = {
  id: "inertia",
  name: "Sleep Inertia",
  subtitle: "Morning: blurred and heavy, slowly coming into focus",
  init() { return {}; },
  draw(ctx, w, h, t) {
    const b = ease(secs(t) / 100);
    ctx.globalCompositeOperation = "source-over";
    ctx.filter = `blur(${(1 - b) * 26}px)`;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `hsl(40, 30%, ${18 + 30 * b}%)`);
    g.addColorStop(1, `hsl(25, 25%, ${10 + 18 * b}%)`);
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, w + 80, h + 80);
    ctx.fillStyle = `rgba(255,240,210,${0.25 + 0.3 * b})`;
    ctx.fillRect(w * 0.58, h * 0.18, w * 0.24, h * 0.34);
    ctx.fillStyle = "rgba(60,40,30,0.55)";
    ctx.fillRect(w * 0.3, h * 0.66, w * 0.42, h * 0.16);
    ctx.beginPath(); ctx.arc(w * 0.2, h * 0.4, h * 0.05, 0, 7);
    ctx.fillStyle = `rgba(255,220,160,${0.4 + 0.3 * b})`; ctx.fill();
    room(ctx, w, h, 0.7, "70,50,40");
    ctx.filter = "none";
    // the heaviness: a dark weight pressing down from the top that lifts with focus
    const v = ctx.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, `rgba(0,0,0,${0.75 * (1 - b)})`);
    v.addColorStop(1, `rgba(0,0,0,${0.3 * (1 - b)})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  },
};

export const chorus = {
  id: "chorus",
  name: "Dawn Chorus",
  subtitle: "Morning: one bird, then another, until the whole sky sings",
  init(w, h) {
    return { lit: 0, birds: Array.from({ length: 10 }, (_, i) => ({ x: w * (0.1 + 0.08 * i + rand(-0.015, 0.015)) })) };
  },
  draw(ctx, w, h, t, s) {
    const n = window.__chorusVoices || 0;
    s.lit += (n / 10 - s.lit) * 0.01;
    const b = s.lit;
    ctx.globalCompositeOperation = "source-over";
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `hsl(220, 35%, ${5 + 40 * b}%)`);
    g.addColorStop(0.7, `hsl(30, ${30 + 40 * b}%, ${8 + 50 * b}%)`);
    g.addColorStop(1, `hsl(35, ${40 + 40 * b}%, ${10 + 55 * b}%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10,8,8,0.92)";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    for (let x = 0; x <= w; x += 40) ctx.lineTo(x, h * 0.62 + Math.sin(x * 0.01) * 10);
    ctx.lineTo(w, h * 0.63); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    // a sagging telegraph wire between two poles, where the birds gather one by one
    const wy = (x) => h * 0.34 + Math.sin((x / w) * Math.PI) * h * 0.08;
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(10,8,8,0.92)";
    ctx.beginPath(); for (let x = 0; x <= w; x += 20) ctx.lineTo(x, wy(x)); ctx.stroke();
    ctx.lineWidth = 10;
    [w * 0.04, w * 0.96].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, h * 0.3); ctx.lineTo(x, h * 0.64); ctx.stroke(); });
    s.birds.forEach((o, i) => {
      o.y = wy(o.x) - 7;
      if (i >= n) return;
      const bob = Math.sin(t * 3 + i) * 1.5;
      ctx.fillStyle = "rgba(10,8,8,0.95)";
      ctx.beginPath(); ctx.ellipse(o.x, o.y + bob, 9, 6, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(o.x + 7, o.y - 5 + bob, 4.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(o.x, o.y, 22, 0, 7);
      ctx.fillStyle = `rgba(255,220,160,${0.05 + 0.04 * Math.sin(t * 2 + i)})`; ctx.fill();
    });
  },
};

export const openwindow = {
  id: "openwindow",
  name: "Open Window",
  subtitle: "Morning: curtains breathing in a cool breeze",
  init() { return {}; },
  draw(ctx, w, h, t) {
    const sec = secs(t);
    const b = ease(sec / 20);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = `hsl(210, 12%, ${20 + 30 * b}%)`;
    ctx.fillRect(0, 0, w, h);
    const lx = w * (0.15 + 0.7 * ((sec / 90) % 1));
    const lg = ctx.createRadialGradient(lx, h * 0.4, 0, lx, h * 0.4, w * 0.25);
    lg.addColorStop(0, `rgba(240,245,255,${0.22 * b})`);
    lg.addColorStop(1, "rgba(240,245,255,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, w, h);
    const wx = w * 0.36, ww = w * 0.28, wy = h * 0.12, wh = h * 0.58;
    ctx.fillStyle = `hsl(200, 40%, ${55 + 25 * b}%)`;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = "rgba(240,240,240,0.8)"; ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    const breathe = 0.5 + 0.5 * Math.sin(sec * 0.45) * Math.sin(sec * 0.13 + 1);
    [[wx, 1], [wx + ww, -1]].forEach(([x0, dir]) => {
      ctx.beginPath();
      ctx.moveTo(x0 - dir * 30, wy - 20);
      const reach = ww * (0.18 + 0.14 * breathe);
      for (let y = wy - 20; y <= wy + wh + 40; y += 10) {
        const d = (y - wy) / wh;
        ctx.lineTo(x0 + dir * (reach * d + Math.sin(y * 0.03 + sec * 1.2) * 10 * d * breathe), y);
      }
      ctx.lineTo(x0 - dir * 30, wy + wh + 40);
      ctx.fillStyle = "rgba(250,248,240,0.72)";
      ctx.fill();
    });
  },
};

export const kettle = {
  id: "kettle",
  name: "Kettle",
  subtitle: "Morning: steam curling up in warm light",
  init() { return { puffs: [] }; },
  draw(ctx, w, h, t, s, p, k) {
    const sec = secs(t);
    const boil = ease(((sec % 60) - 5) / 35);
    ctx.globalCompositeOperation = "source-over";
    const g = ctx.createRadialGradient(w * 0.5, h * 0.55, 0, w * 0.5, h * 0.55, Math.max(w, h) * 0.7);
    g.addColorStop(0, "hsl(32, 60%, 34%)");
    g.addColorStop(1, "hsl(20, 40%, 8%)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const cx = w * 0.5, by = h * 0.82;
    ctx.fillStyle = "rgba(20,14,10,0.95)";
    ctx.fillRect(0, by, w, h - by);
    ctx.beginPath(); ctx.ellipse(cx, by - h * 0.09, h * 0.12, h * 0.1, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + h * 0.1, by - h * 0.12); ctx.lineTo(cx + h * 0.2, by - h * 0.2); ctx.lineTo(cx + h * 0.19, by - h * 0.17); ctx.lineTo(cx + h * 0.1, by - h * 0.06); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = "rgba(20,14,10,0.95)";
    ctx.beginPath(); ctx.arc(cx, by - h * 0.19, h * 0.07, Math.PI, 0); ctx.stroke();
    if (s.puffs.length < 140 && Math.random() < 0.15 + 0.6 * boil) s.puffs.push({ x: cx + h * 0.2, y: by - h * 0.2, r: rand(6, 14), life: 0, ph: rand(0, 9) });
    ctx.globalCompositeOperation = "lighter";
    s.puffs = s.puffs.filter((q) => q.life < 1);
    s.puffs.forEach((q) => {
      q.life += 0.003 * k;
      q.y -= 0.9 * k;
      q.r += 0.12 * k;
      const x = q.x + Math.sin(q.life * 6 + q.ph) * 30 * q.life;
      const gg = ctx.createRadialGradient(x, q.y, 0, x, q.y, q.r);
      gg.addColorStop(0, `rgba(255,236,210,${0.09 * (1 - q.life)})`);
      gg.addColorStop(1, "rgba(255,236,210,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(x - q.r, q.y - q.r, q.r * 2, q.r * 2);
    });
    ctx.globalCompositeOperation = "source-over";
  },
};

export const walk = {
  id: "walk",
  name: "Morning Walk",
  subtitle: "Morning: frost, breath clouds and slow footsteps, awake this time",
  init(w, h) {
    return { frost: Array.from({ length: 160 }, () => ({ x: rand(0, w), y: rand(h * 0.72, h), r: rand(0.5, 1.8) })), breaths: [], prints: [], lastStep: -1 };
  },
  draw(ctx, w, h, t, s, p, k) {
    const sec = secs(t);
    ctx.globalCompositeOperation = "source-over";
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "hsl(205, 35%, 62%)");
    g.addColorStop(0.7, "hsl(30, 40%, 80%)");
    g.addColorStop(0.72, "hsl(200, 20%, 86%)");
    g.addColorStop(1, "hsl(205, 25%, 72%)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    s.frost.forEach((f) => { ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(sec + f.x)})`; ctx.fillRect(f.x, f.y, f.r, f.r); });
    const span = w + 200;
    const x = ((sec * 40) % span) - 100;
    const step = Math.floor(sec / 0.9);
    const gy = h * 0.8;
    if (step !== s.lastStep) {
      s.lastStep = step;
      s.prints.push({ x, y: gy + (step % 2 ? 4 : -4), a: 0.5 });
      if (step % 3 === 0) s.breaths.push({ x: x + 22, y: gy - 118, r: 6, a: 0.5 });
    }
    s.prints = s.prints.filter((q) => (q.a -= 0.0008 * k) > 0);
    s.prints.forEach((q) => { ctx.fillStyle = `rgba(120,140,160,${q.a})`; ctx.beginPath(); ctx.ellipse(q.x, q.y, 7, 3, 0, 0, 7); ctx.fill(); });
    const ph = (sec / 0.9) * Math.PI;
    ctx.strokeStyle = "rgba(40,44,56,0.9)"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, gy - 50); ctx.lineTo(x + Math.sin(ph) * 16, gy);
    ctx.moveTo(x, gy - 50); ctx.lineTo(x - Math.sin(ph) * 16, gy);
    ctx.moveTo(x, gy - 50); ctx.lineTo(x, gy - 100);
    ctx.moveTo(x, gy - 92); ctx.lineTo(x - Math.sin(ph) * 12, gy - 60);
    ctx.stroke();
    ctx.fillStyle = "rgba(40,44,56,0.9)";
    ctx.beginPath(); ctx.arc(x + 2, gy - 114, 11, 0, 7); ctx.fill();
    s.breaths = s.breaths.filter((q) => (q.a -= 0.004 * k) > 0);
    s.breaths.forEach((q) => {
      q.x += 0.55 * k; q.y -= 0.1 * k; q.r += 0.2 * k;
      const gg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
      gg.addColorStop(0, `rgba(255,255,255,${q.a})`);
      gg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
    });
  },
};

export const madeit = {
  id: "madeit",
  name: "You Made It",
  subtitle: "Morning: for mornings after no sleep at all",
  init() { return {}; },
  draw(ctx, w, h, t) {
    const sec = secs(t);
    const b = ease(sec / 12);
    const pulse = 0.85 + 0.15 * Math.sin(sec * 0.5);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "hsl(20, 35%, 7%)";
    ctx.fillRect(0, 0, w, h);
    const R = Math.max(w, h) * 0.6 * pulse;
    const g = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, R);
    g.addColorStop(0, `rgba(255,200,140,${0.55 * b})`);
    g.addColorStop(0.4, `rgba(230,140,90,${0.25 * b})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  },
};

export const NEW_MORNING = [hypnopompia, inertia, chorus, openwindow, kettle, walk, madeit];
