import { useEffect, useRef, useState } from "react";
import { askLocation, noonAltitude, placeCoords, sunTimes } from "@/sunSync";
import { SYNODIC } from "@/moon";


const DAY = 86400000;
const windows = (now) => {
  const [lat, lng] = placeCoords();
  return [-2, -1, 0, 1].map((d) => sunTimes(now + d * DAY, lat, lng)).filter(Boolean);
};

// Round 268: a sundial. By day the sun runs right (sunrise, by the morning MODES link) to left (sunset, by the sleepless one);
// by night the moon runs back left (sunset) to right (sunrise). Returns x: 0 = left end, 1 = right end
const MORPH = 4 * 60000;
export const dial = (now) => {
  const w = windows(now);
  const up = w.find(([r, s]) => now >= r && now < s);
  if (up) return { day: true, x: 1 - (now - up[0]) / (up[1] - up[0]), edge: Math.min(now - up[0], up[1] - now), rise: up[0], set: up[1] };
  const set = Math.max(...w.map(([, s]) => s).filter((s) => s <= now));
  const rise = Math.min(...w.map(([r]) => r).filter((r) => r > now));
  return { day: false, x: (now - set) / (rise - set), edge: Math.min(now - set, rise - now), rise, set };
};

// Round 294: "3h 12m"
const span = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Round 294: the arc warms from grey to soft amber in the 90 minutes before sunrise, stays warm by day, and cools over the last hour before sunset
const warmth = (d, now) => d.day ? clamp01((d.set - now) / (60 * 60000)) : clamp01(1 - (d.rise - now) / (90 * 60000));
const arcStroke = (w) => `rgba(255, ${Math.round(255 - 59 * w)}, ${Math.round(255 - 135 * w)}, ${(0.13 + 0.2 * w).toFixed(3)})`;
// Round 294: the arc reaches as wide as the top labels and the NHS link allow
const BLOCKERS = ["[data-testid=sleepless-switch-button] .ml-label", "[data-testid=morning-switch-button] .ml-label", "[data-testid=sunrise-button] .ml-label", "[data-testid=nhs-mode-link]"];
const useArcBounds = (ref) => {
  const [b, setB] = useState(null);
  useEffect(() => {
    const measure = () => {
      const arc = ref.current;
      if (!arc) return;
      const a = arc.getBoundingClientRect(), W = window.innerWidth;
      let l = 0, r = 0;
      for (const sel of BLOCKERS) {
        const e = document.querySelector(sel);
        const q = e && e.offsetParent ? e.getBoundingClientRect() : null;
        if (!q || !q.width) continue;
        const left = q.left + q.width / 2 < W / 2;
        const beside = q.top < a.bottom + 4 && q.bottom > a.top - 4;
        if (!beside && sel.includes("nhs")) continue;
        // beside the arc: stop just short of it; below the arc: rise from above its middle
        const edge = beside ? (left ? q.right + 14 : W - q.left + 14) : (left ? q.left + q.width / 2 : W - q.left - q.width / 2);
        if (left) l = Math.max(l, edge); else r = Math.max(r, edge);
      }
      l = Math.round(Math.max(l, 24)); r = Math.round(Math.max(r, 24));
      setB((o) => (o && o.l === l && o.r === r ? o : { l, r }));
    };
    measure();
    const id = setInterval(measure, 1000);
    window.addEventListener("resize", measure);
    return () => { clearInterval(id); window.removeEventListener("resize", measure); };
  }, [ref]);
  return b;
};

const MoonFace = ({ age, lit }) => {
  const waxing = age < SYNODIC / 2, r = 50, rx = r * Math.abs(1 - 2 * lit), gibbous = lit > 0.5;
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r} A ${rx} ${r} 0 0 ${waxing === gibbous ? 1 : 0} 0 ${-r} Z`;
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden="true">
      <circle r={r} fill="rgba(200,205,225,0.18)" />
      <path d={d} fill="rgba(236,238,246,0.95)" />
    </svg>
  );
};

// Round 260: a small, faint sky arc between the two MODES links; Round 268: it is a sundial
export const SkyArc = ({ moon }) => {
  const [now, setNow] = useState(() => Date.now() + (window.__sunShift || 0));
  useEffect(() => {
    askLocation();
    const f = () => setNow(Date.now() + (window.__sunShift || 0));
    window.addEventListener("sun:place", f);
    return () => window.removeEventListener("sun:place", f);
  }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + (window.__sunShift || 0)), window.__skyTick || 15000);
    return () => clearInterval(id);
  }, []);
  // Round 288: hovering (or tapping) the sun or moon shows the time
  const [tip, setTip] = useState(false);
  useEffect(() => {
    if (tip !== "tap") return;
    const t = setTimeout(() => setTip(false), 3500);
    return () => clearTimeout(t);
  }, [tip]);
  const ref = useRef(null);
  const bounds = useArcBounds(ref);
  const d = dial(now);
  // Round 296: on full-moon nights the moon glows a little brighter, like the real sky (changes only with the phase, so it never flashes)
  const full = Math.max(0, Math.min(1, (moon.phase.lit - 0.85) / 0.15));
  // at sunrise and sunset the two bodies cross-fade over a few minutes at the arc's end
  const near = Math.max(0, Math.min(1, d.edge / MORPH));
  const sunOp = d.day ? 0.5 + 0.5 * near : 0.5 - 0.5 * near;
  // Round 295: the arc sits higher in summer and lower in winter, from today's real noon sun height here
  const alt = Math.max(0, noonAltitude(now, placeCoords()[0]));
  // Round 305: a bigger arc, so even winter's low sun has more sky to travel
  const f = Math.max(0.6, Math.min(1, 0.6 + 0.4 * Math.sin((alt * Math.PI) / 180)));
  const g = f * 4 * d.x * (1 - d.x);
  const pos = { left: `${d.x * 100}%`, top: `calc((1 - ${g}) * 100%)` };
  const time = new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const toGo = d.day ? `sunset in ${span(d.set - now)}` : `sunrise in ${span(d.rise - now)}`;
  const w = warmth(d, now);
  const t = d.x;
  const trail = `M 0 10 Q ${(50 * t).toFixed(2)} ${(10 - 20 * f * t).toFixed(2)} ${(100 * t).toFixed(2)} ${(10 - 40 * f * t * (1 - t)).toFixed(2)}`;
  const label = d.day ? "sundial: the sun, travelling from sunrise on the right to sunset on the left" : `sundial: the ${moon.phase.name}, travelling from sunset on the left to sunrise on the right`;
  return (
    <div ref={ref} className="sky-arc" data-testid="sky-arc" data-body={d.day ? "sun" : "moon"} data-x={d.x.toFixed(3)} data-warm={w.toFixed(2)} data-height={f.toFixed(2)} role="img" aria-label={label}
      style={bounds ? { left: bounds.l, right: bounds.r, "--arc-stroke": arcStroke(w) } : { "--arc-stroke": arcStroke(w) }}>
      <svg className="sky-arc-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M 0 10 Q 50 ${(10 - 20 * f).toFixed(2)} 100 10`} vectorEffect="non-scaling-stroke" />
        {/* Round 294: the night so far, a faint glowing trail behind the moon */}
        {!d.day && <path className="sky-trail" d={trail} vectorEffect="non-scaling-stroke" data-testid="sky-trail" style={{ opacity: 1 - sunOp }} />}
      </svg>
      {/* Round 305: a soft, realistic glow; the sun's halo warms towards the horizon */}
      <span className="sky-body sky-sun" data-testid="sky-sun" style={{ ...pos, opacity: 0.85 * sunOp, "--low": (1 - Math.min(1, g / Math.max(f, 0.01) * 1.6)).toFixed(2) }} />
      <span className="sky-body sky-moon" data-testid="sky-moon" data-full={full.toFixed(2)}
        style={{ ...pos, "--full": full.toFixed(2), opacity: (0.7 + 0.25 * full) * (1 - sunOp), filter: `drop-shadow(0 0 ${(6 + 10 * full).toFixed(1)}px rgba(226, 231, 250, ${(0.35 + 0.4 * full).toFixed(2)}))` }}>
        <MoonFace age={moon.phase.age} lit={moon.phase.lit} />
      </span>
      <button type="button" className="sky-hit" style={pos} aria-label={`the time is ${time}, ${toGo}${d.day ? "" : `, ${moon.phase.name}`}`} data-testid="sky-time-target"
        onPointerEnter={(e) => e.pointerType === "mouse" && setTip("hover")} onPointerLeave={(e) => e.pointerType === "mouse" && setTip(false)}
        onFocus={() => setTip("hover")} onBlur={() => setTip(false)} onClick={() => setTip("tap")} />
      {tip && (
        <span className="sky-time" style={{ ...pos, transform: `translateX(${-d.x * 100}%)` }} data-testid="sky-time" role="status">
          <span className="sky-time-clock">{time} <span className="sky-time-togo" data-testid="sky-time-togo">· {toGo}</span></span>
          {!d.day && <span className="sky-time-moon" data-testid="sky-time-moon">{moon.phase.name}</span>}
        </span>
      )}
    </div>
  );
};
