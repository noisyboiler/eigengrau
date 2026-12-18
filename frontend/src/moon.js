import { useEffect, useState } from "react";

// Round 186: the real moon's phase; nights on the sleepless side grow deeper towards new moon
export const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];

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
// Round 342: the next full and new moon from the same cycle the sundial's moon uses
export const nextMoonEvents = (now = Date.now()) => {
  const { age } = moonPhase(now);
  const half = SYNODIC / 2;
  return { full: now + ((age < half ? half : SYNODIC + half) - age) * 86400000, new: now + (SYNODIC - age) * 86400000 };
};

// Round 261: moon sync is always on
export const useMoonSync = () => {
  const [phase, setPhase] = useState(() => moonPhase(Date.now() + (window.__moonShift || 0)));
  useEffect(() => {
    const id = setInterval(() => setPhase(moonPhase(Date.now() + (window.__moonShift || 0))), 60000);
    return () => clearInterval(id);
  }, []);
  window.__moon = { ...phase, on: true };
  return { on: true, phase, depth: 1 - phase.lit };
};

// a slow, still veil of extra dark: up to 45% at new moon, none at full moon
export const MoonVeil = ({ moon, show }) => (
  <div className="moon-veil" aria-hidden="true" data-testid="moon-veil" style={{ opacity: moon.on && show ? 0.45 * moon.depth : 0 }} />
);

// Round 347: on full-moon nights the screen glows a little silver, very slowly breathing, and the date is marked faintly
export const FullMoonGlow = ({ moon, show }) => (moon.phase.name === "full moon" && show ? (
  <div className="full-moon-glow" data-testid="full-moon-glow">
    <span className="full-moon-note" data-testid="full-moon-note">full moon tonight</span>
  </div>
) : null);
