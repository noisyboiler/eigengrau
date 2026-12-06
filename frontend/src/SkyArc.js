import { useEffect, useState } from "react";
import { askLocation, placeCoords, sunTimes } from "@/sunSync";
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
  if (up) return { day: true, x: 1 - (now - up[0]) / (up[1] - up[0]), edge: Math.min(now - up[0], up[1] - now) };
  const set = Math.max(...w.map(([, s]) => s).filter((s) => s <= now));
  const rise = Math.min(...w.map(([r]) => r).filter((r) => r > now));
  return { day: false, x: (now - set) / (rise - set), edge: Math.min(now - set, rise - now) };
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
  useEffect(() => { askLocation(() => setNow(Date.now() + (window.__sunShift || 0))); }, []);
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
  const d = dial(now);
  // at sunrise and sunset the two bodies cross-fade over a few minutes at the arc's end
  const near = Math.max(0, Math.min(1, d.edge / MORPH));
  const sunOp = d.day ? 0.5 + 0.5 * near : 0.5 - 0.5 * near;
  const g = 4 * d.x * (1 - d.x);
  const pos = { left: `${d.x * 100}%`, top: `calc((1 - ${g}) * 100%)` };
  const time = new Date(Date.now()).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const label = d.day ? "sundial: the sun, travelling from sunrise on the right to sunset on the left" : `sundial: the ${moon.phase.name}, travelling from sunset on the left to sunrise on the right`;
  return (
    <div className="sky-arc" data-testid="sky-arc" data-body={d.day ? "sun" : "moon"} data-x={d.x.toFixed(3)} role="img" aria-label={label} >
      <svg className="sky-arc-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 0 10 Q 50 -10 100 10" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="sky-body sky-sun" data-testid="sky-sun" style={{ ...pos, opacity: 0.85 * sunOp }} />
      <span className="sky-body sky-moon" data-testid="sky-moon" style={{ ...pos, opacity: 0.7 * (1 - sunOp) }}>
        <MoonFace age={moon.phase.age} lit={moon.phase.lit} />
      </span>
      <button type="button" className="sky-hit" style={pos} aria-label={`the time is ${time}`} data-testid="sky-time-target"
        onPointerEnter={(e) => e.pointerType === "mouse" && setTip("hover")} onPointerLeave={(e) => e.pointerType === "mouse" && setTip(false)}
        onFocus={() => setTip("hover")} onBlur={() => setTip(false)} onClick={() => setTip("tap")} />
      {tip && <span className="sky-time" style={pos} data-testid="sky-time" role="status">{time}</span>}
    </div>
  );
};
