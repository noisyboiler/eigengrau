import { useEffect, useRef, useState } from "react";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";

// Round 263: sleep (Milky Way), then every sleepless mode, then every morning mode, resting on You Made It
const NIGHT = EFFECTS.filter((e) => e.id !== "milkyway" && !ACID_MODES.includes(e.id) && !MORNING_MODES.includes(e.id)).map((e) => e.id);
const MORNING = EFFECTS.filter((e) => MORNING_MODES.includes(e.id)).map((e) => e.id);
export const JOURNEY = ["milkyway", ...NIGHT, ...MORNING];
const indexOf = (id) => EFFECTS.findIndex((e) => e.id === id);

export const useJourney = ({ effectId, setIndex, goSide }) => {
  const [step, setStep] = useState(null);
  const live = useRef({});
  live.current = { effectId, setIndex, goSide };
  const go = (n) => {
    const id = JOURNEY[n], { effectId: now, setIndex: set, goSide: cross } = live.current;
    // the night -> morning crossing uses the gentle morning fade; other steps the usual mode fade
    if (MORNING_MODES.includes(id) && !MORNING_MODES.includes(now)) cross(id); else set(indexOf(id));
    setStep(n === JOURNEY.length - 1 ? null : n);
  };
  useEffect(() => {
    if (step === null) return;
    const t = setTimeout(() => go(step + 1), window.__journeyMs || 120000);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // picking a mode by hand (or anything else changing the mode) ends the journey
  useEffect(() => { if (step !== null && effectId !== JOURNEY[step]) setStep(null); }, [effectId, step]);
  useEffect(() => { window.__journey = step; }, [step]);
  const stop = () => setStep(null);
  return { on: step !== null, step, stop, toggle: () => (step === null ? go(0) : stop()) };
};
