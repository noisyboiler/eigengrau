const rand = (a, b) => a + Math.random() * (b - a);
const START = ((28 * 24 + 6) * 60 + 42) * 60 + 12;
const pad = (n) => String(n).padStart(2, "0");

const clouds = (w, h) => {
  const c = Object.assign(document.createElement("canvas"), { width: w * 2, height: h });
  const g = c.getContext("2d");
  for (let i = 0; i < 160; i++) {
    const x = rand(0, w * 2), y = rand(-h * 0.1, h * 0.75), r = rand(h * 0.08, h * 0.3);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    const l = rand(16, 28);
    grd.addColorStop(0, `hsla(225,20%,${l}%,0.26)`);
    grd.addColorStop(1, "hsla(220,18%,10%,0)");
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
};

const engine = (ctx, x, y, r, tilt) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const glow = ctx.createRadialGradient(0, r * 1.4, 0, 0, r * 1.4, r * 2.2);
  glow.addColorStop(0, "rgba(255,140,60,0.35)");
  glow.addColorStop(1, "rgba(255,140,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-r * 2.2, -r * 0.8, r * 4.4, r * 4.4);
  ctx.fillStyle = "#07080c";
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, -r * 1.3); ctx.lineTo(r * 0.6, -r * 1.3);
  ctx.lineTo(r * 0.5, r * 1.3); ctx.lineTo(-r * 0.5, r * 1.3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(120,130,150,0.35)";
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath(); ctx.ellipse(0, -r * 1.3, r * 0.6, r * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
};

export const darko = {
  id: "darko",
  name: "donnie darko",
  subtitle: "A jet engine falling through a dark sky, and the clock running down",
  init(w, h) {
    return { bg: clouds(w, h), drift: 0, fall: rand(0, 1), ex: rand(0.25, 0.75), born: performance.now() };
  },
  draw(ctx, w, h, t, s, p, k) {
    ctx.globalCompositeOperation = "source-over";
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#05060b");
    sky.addColorStop(0.7, "#0c1020");
    sky.addColorStop(1, "#141528");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const moon = ctx.createRadialGradient(w * 0.78, h * 0.22, 0, w * 0.78, h * 0.22, h * 0.22);
    moon.addColorStop(0, "rgba(210,220,240,0.4)");
    moon.addColorStop(0.15, "rgba(170,180,210,0.12)");
    moon.addColorStop(1, "rgba(170,180,210,0)");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, w, h);
    s.fall += 0.0006 * k;
    if (s.fall > 1.15) { s.fall = -0.15; s.ex = rand(0.25, 0.75); }
    const r = Math.min(w, h) * (0.02 + s.fall * 0.035);
    engine(ctx, w * s.ex + Math.sin(t * 0.2) * w * 0.02, h * s.fall, r, 0.35 + Math.sin(t * 0.15) * 0.25);
    window.__darkoFall = s.fall;
    s.drift = (s.drift + 0.15 * k) % w;
    ctx.drawImage(s.bg, -s.drift, 0);
    ctx.drawImage(s.bg, w * 2 - s.drift, 0);
    const left = Math.max(0, START - Math.floor((performance.now() - s.born) / 1000));
    const txt = `${pad(Math.floor(left / 86400))}:${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
    window.__darkoClock = txt;
    ctx.font = `300 ${Math.round(Math.min(w, h) * 0.05)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(190,200,225,0.32)";
    ctx.fillText(txt, w / 2, h * 0.82);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  },
};
