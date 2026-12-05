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

export const NEW_MORNING = [hypnopompia, inertia, chorus, madeit];
