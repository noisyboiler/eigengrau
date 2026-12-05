import { useEffect, useState } from "react";
import { placeCoords, sunTimes } from "@/sunSync";
import { SYNODIC } from "@/moon";

const DAY = 86400000;
const windows = (now, lag = 0) => {
  const [lat, lng] = placeCoords();
  return [-2, -1, 0, 1].map((d) => sunTimes(now + d * DAY, lat, lng)).filter(Boolean).map(([r, s]) => [r + lag, s + lag]);
};

// where a body is along its arc: 0 = rising (left), 1 = setting (right); outside its window it waits at the nearer end
export const arcPlace = (now, lag = 0) => {
  const w = windows(now, lag);
  const up = w.find(([r, s]) => now >= r && now < s);
  if (up) return { f: (now - up[0]) / (up[1] - up[0]), up: true };
  const nextRise = Math.min(...w.map(([r]) => r).filter((r) => r > now));
  const lastSet = Math.max(...w.map(([, s]) => s).filter((s) => s <= now));
  return { f: nextRise - now < now - lastSet ? 0 : 1, up: false };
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

// Round 260: a small, faint sky arc between the two MODES links with the real sun by day or moon by night
export const SkyArc = ({ moon }) => {
  const [now, setNow] = useState(() => Date.now() + (window.__sunShift || 0));
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + (window.__sunShift || 0)), window.__skyTick || 60000);
    return () => clearInterval(id);
  }, []);
  const sun = arcPlace(now);
  const isMoon = !sun.up;
  const at = isMoon ? arcPlace(now, (moon.phase.age / SYNODIC) * DAY) : sun;
  const g = 4 * at.f * (1 - at.f);
  const label = isMoon ? `the ${moon.phase.name}, ${at.up ? "in the sky now" : "below the horizon"}` : "the sun, in the sky now";
  return (
    <div className="sky-arc" data-testid="sky-arc" data-body={isMoon ? "moon" : "sun"} data-f={at.f.toFixed(3)} data-up={at.up} role="img" aria-label={label} title={label}>
      <svg className="sky-arc-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 0 10 Q 50 -10 100 10" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className={`sky-body sky-${isMoon ? "moon" : "sun"}`} data-testid={`sky-${isMoon ? "moon" : "sun"}`} data-up={at.up}
        style={{ left: `${at.f * 100}%`, top: `calc((1 - ${g}) * 100%)` }}>
        {isMoon && <MoonFace age={moon.phase.age} lit={moon.phase.lit} />}
      </span>
    </div>
  );
};
