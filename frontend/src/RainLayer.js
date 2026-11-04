import { useEffect, useRef } from "react";
import { getAudio } from "@/audio";
import { humFlags } from "@/humSurprise";
import { hyper, hyperHue } from "@/hyperColour";

const rand = (a, b) => a + Math.random() * (b - a);

const makePools = (w) => {
  const n = Math.max(4, Math.round(w / 220));
  return Array.from({ length: n }, (_, i) => ({ x: ((i + rand(0.2, 0.8)) / n) * w, max: rand(40, 110), lv: 0, ph: rand(0, 6.28) }));
};

const drawPuddles = (ctx, h, pools, t) => {
  ctx.globalCompositeOperation = "lighter";
  pools.forEach((p, i) => {
    if (p.lv < 0.02) return;
    const rx = p.max * (0.25 + p.lv * 0.75), ry = 3 + p.lv * 8, y = h - 5;
    const shimmer = 0.85 + 0.15 * Math.sin(t * 1.3 + p.ph);
    const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, rx);
    g.addColorStop(0, hyper(i * 83, 0.6 * p.lv * shimmer));
    g.addColorStop(0.55, hyper(i * 83 + 40, 0.28 * p.lv, 50));
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(p.x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalCompositeOperation = "source-over";
};

const rumble = () => {
  if (humFlags.quiet) return;
  const { ctx, out } = getAudio();
  const t = ctx.currentTime, secs = 4.5;
  const buf = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = last * 6; }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 160;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.12, t + 0.6);
  g.gain.linearRampToValueAtTime(0.05, t + 1.6);
  g.gain.linearRampToValueAtTime(0.09, t + 2.2);
  g.gain.linearRampToValueAtTime(0.0001, t + secs);
  src.connect(lp).connect(g).connect(out);
  src.start(t);
};

export const RainLayer = () => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d");
    let w, h, raf, pools, flash = 0, flashHue = 0, thunderTimer;
    const size = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; pools = makePools(w); };
    size();
    window.addEventListener("resize", size);
    const thunder = () => {
      if (humFlags.quiet) return;
      flash = 1;
      flashHue = hyperHue(300);
      setTimeout(rumble, 700);
      window.__thunders = (window.__thunders || 0) + 1;
    };
    const schedule = () => { thunderTimer = setTimeout(() => { thunder(); schedule(); }, rand(45000, 120000)); };
    schedule();
    window.__thunderNow = thunder;
    const drop = (y = Math.random() * h) => ({ x: Math.random() * w, y, len: 10 + Math.random() * 18, v: 4 + Math.random() * 5, a: 0.12 + Math.random() * 0.25 });
    const drops = Array.from({ length: 160 }, () => drop());
    const loop = (now) => {
      const t = (now || 0) / 1000;
      ctx.clearRect(0, 0, w, h);
      if (flash > 0.01) {
        ctx.fillStyle = `hsla(${flashHue},100%,70%,${flash * 0.22})`;
        ctx.fillRect(0, 0, w, h);
        flash *= flash > 0.6 && Math.random() < 0.1 ? 1 : 0.93;
      }
      ctx.lineCap = "round";
      drops.forEach((d, i) => {
        d.y += d.v;
        d.x -= d.v * 0.12;
        if (d.y > h - 8) {
          const x = ((d.x % w) + w) % w;
          pools.forEach((p) => { if (Math.abs(x - p.x) < p.max * 0.9) p.lv = Math.min(1, p.lv + 0.06); });
          drops[i] = drop(-20);
        }
        ctx.strokeStyle = hyper(i * 47, Math.min(1, d.a * 2.2));
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len * 0.12, d.y - d.len);
        ctx.stroke();
      });
      pools.forEach((p) => { p.lv = Math.max(0, p.lv - 0.00015); });
      drawPuddles(ctx, h, pools, t);
      window.__puddleLevel = Math.max(...pools.map((p) => p.lv));
      window.__puddleCount = pools.length;
      window.__flash = flash;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); clearTimeout(thunderTimer); delete window.__thunderNow; window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="rain-layer" data-testid="rain-layer" aria-hidden="true" />;
};
