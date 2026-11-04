import { useEffect, useRef } from "react";

const BUCKETS = 28;

const drawPuddles = (ctx, w, h, pools) => {
  ctx.globalCompositeOperation = "lighter";
  const bw = w / BUCKETS;
  pools.forEach((lv, i) => {
    if (lv < 0.02) return;
    const x = (i + 0.5) * bw, y = h - 6, rx = bw * (0.4 + lv * 0.9), ry = 3 + lv * 9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, `rgba(170,200,255,${0.5 * lv})`);
    g.addColorStop(0.6, `rgba(130,160,255,${0.22 * lv})`);
    g.addColorStop(1, "rgba(120,150,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalCompositeOperation = "source-over";
};

export const RainLayer = () => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext("2d");
    let w, h, raf;
    const size = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; };
    size();
    window.addEventListener("resize", size);
    const drop = (y = Math.random() * h) => ({ x: Math.random() * w, y, len: 10 + Math.random() * 18, v: 4 + Math.random() * 5, a: 0.12 + Math.random() * 0.25 });
    const drops = Array.from({ length: 160 }, () => drop());
    const pools = new Array(BUCKETS).fill(0);
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      drops.forEach((d, i) => {
        d.y += d.v;
        d.x -= d.v * 0.12;
        if (d.y > h - 8) {
          const b = Math.floor(((d.x % w) + w) % w / (w / BUCKETS));
          pools[b] = Math.min(1, pools[b] + 0.04);
          drops[i] = drop(-20);
        }
        ctx.strokeStyle = `rgba(200,215,255,${d.a})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len * 0.12, d.y - d.len);
        ctx.stroke();
      });
      for (let i = 0; i < BUCKETS; i++) pools[i] = Math.max(0, pools[i] - 0.00015);
      drawPuddles(ctx, w, h, pools);
      window.__puddleLevel = Math.max(...pools);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="rain-layer" data-testid="rain-layer" aria-hidden="true" />;
};
