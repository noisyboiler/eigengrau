import { useEffect, useState } from "react";

// Round 186: the real moon's phase; nights on the sleepless side grow deeper towards new moon
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
const KEY = "eigengrau-moon-sync";

export const moonPhase = (now = Date.now()) => {
  const age = ((((now - NEW_MOON) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  // named from how full it looks, so the name always matches the % lit (Round 198)
  const waxing = age < SYNODIC / 2;
  const name = lit < 0.03 ? NAMES[0] : lit > 0.97 ? NAMES[4]
    : lit >= 0.4 && lit <= 0.6 ? NAMES[waxing ? 2 : 6]
    : lit < 0.4 ? NAMES[waxing ? 1 : 7] : NAMES[waxing ? 3 : 5];
  return { age, lit, name };
};

export const useMoonSync = () => {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [phase, setPhase] = useState(() => moonPhase(Date.now() + (window.__moonShift || 0)));
  useEffect(() => { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* private mode */ } }, [on]);
  useEffect(() => {
    const id = setInterval(() => setPhase(moonPhase(Date.now() + (window.__moonShift || 0))), 60000);
    return () => clearInterval(id);
  }, []);
  window.__moon = { ...phase, on };
  return { on, toggle: () => setOn((v) => !v), phase, depth: 1 - phase.lit };
};

// rounded so the % never contradicts the name at new or full moon
const litPct = (lit) => (lit < 0.03 ? Math.min(2, Math.round(lit * 100)) : lit > 0.97 ? Math.max(98, Math.round(lit * 100)) : Math.round(lit * 100));

export const MoonSyncControl = ({ moon }) => (
  <button className="audio-toggle" onClick={moon.toggle} data-active={moon.on} aria-pressed={moon.on} data-testid="moon-sync-button"
    aria-label="Follow the real moon: deeper nights towards new moon" title={`${moon.phase.name}, ${litPct(moon.phase.lit)}% lit`}>
    <span className="at-led" />
    <span className="at-label">moon sync</span>
    <span className="at-state" data-testid="moon-sync-button-state">{moon.on ? "on" : "off"}</span>
  </button>
);

// a slow, still veil of extra dark: up to 45% at new moon, none at full moon
export const MoonVeil = ({ moon, show }) => (
  <div className="moon-veil" aria-hidden="true" data-testid="moon-veil" style={{ opacity: moon.on && show ? 0.45 * moon.depth : 0 }} />
);

// Round 197: a faint moon in Eigengrau showing tonight's real phase (lit side right while waxing, as seen from the UK)
export const MoonInSky = ({ moon, show }) => {
  if (!moon.on || !show) return null;
  const { age, lit } = moon.phase;
  const waxing = age < SYNODIC / 2;
  const r = 50;
  const rx = r * Math.abs(1 - 2 * lit);
  const gibbous = lit > 0.5;
  const outer = waxing ? 1 : 0;
  const term = waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1);
  const d = `M 0 ${-r} A ${r} ${r} 0 0 ${outer} 0 ${r} A ${rx} ${r} 0 0 ${term} 0 ${-r} Z`;
  return (
    <div className="sky-moon" aria-hidden="true" data-testid="sky-moon" data-lit={lit.toFixed(2)} data-waxing={waxing}>
      <svg viewBox="-60 -60 120 120">
        <defs>
          <radialGradient id="moonGlow"><stop offset="0.6" stopColor="rgba(220,225,240,0.18)" /><stop offset="1" stopColor="rgba(220,225,240,0)" /></radialGradient>
        </defs>
        <circle r="60" fill="url(#moonGlow)" opacity={0.3 + 0.7 * lit} />
        <circle r={r} fill="rgba(200,205,225,0.06)" />
        <path d={d} fill="rgba(226,229,240,0.62)" />
      </svg>
    </div>
  );
};
