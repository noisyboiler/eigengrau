import { useEffect, useRef } from "react";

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
    const loop = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      drops.forEach((d, i) => {
        d.y += d.v;
        d.x -= d.v * 0.12;
        if (d.y > h) drops[i] = drop(-20);
        ctx.strokeStyle = `rgba(200,215,255,${d.a})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len * 0.12, d.y - d.len);
        ctx.stroke();
      });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="rain-layer" data-testid="rain-layer" aria-hidden="true" />;
};
