import { useEffect, useState } from "react";

// Round 186: the real moon's phase; nights on the sleepless side grow deeper towards new moon
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
const KEY = "eigengrau-moon-sync";

export const moonPhase = (now = Date.now()) => {
  const age = ((((now - NEW_MOON) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  return { age, lit, name: NAMES[Math.round((age / SYNODIC) * 8) % 8] };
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

export const MoonSyncControl = ({ moon }) => (
  <button className="audio-toggle" onClick={moon.toggle} data-active={moon.on} aria-pressed={moon.on} data-testid="moon-sync-button"
    aria-label="Follow the real moon: deeper nights towards new moon" title={`${moon.phase.name}, ${Math.round(moon.phase.lit * 100)}% lit`}>
    <span className="at-led" />
    <span className="at-label">moon sync</span>
    <span className="at-state" data-testid="moon-sync-button-state">{moon.on ? "on" : "off"}</span>
  </button>
);

// a slow, still veil of extra dark: up to 45% at new moon, none at full moon
export const MoonVeil = ({ moon, show }) => (
  <div className="moon-veil" aria-hidden="true" data-testid="moon-veil" style={{ opacity: moon.on && show ? 0.45 * moon.depth : 0 }} />
);
