import { useEffect, useRef, useState } from "react";
import { ACID_MODES, EFFECTS, MORNING_MODES, idx } from "@/src/data";

// Journey.js (Round 263): sleep (Milky Way), then every sleepless mode, then every morning mode, resting on You Made It
const NIGHT = EFFECTS.filter((e) => e.id !== "milkyway" && !ACID_MODES.includes(e.id) && !MORNING_MODES.includes(e.id)).map((e) => e.id);
const MORNING = EFFECTS.filter((e) => MORNING_MODES.includes(e.id)).map((e) => e.id);
export const JOURNEY = ["milkyway", ...NIGHT, ...MORNING];

// Round 265: minutes per mode (1, 2, 3 or 5); read as each mode starts, so a change mid-journey applies from the next mode
export const useJourney = ({ effectId, setIndex, goSide, mins }: { effectId: string; setIndex: (i: number) => void; goSide: (id: string) => void; mins: number }) => {
  const [step, setStep] = useState<number | null>(null);
  const live = useRef({ effectId, setIndex, goSide, mins });
  live.current = { effectId, setIndex, goSide, mins };
  const go = (n: number) => {
    const id = JOURNEY[n], { effectId: now, setIndex: set, goSide: cross } = live.current;
    // the night -> morning crossing uses the gentle morning fade; other steps the usual mode fade
    if (MORNING_MODES.includes(id) && !MORNING_MODES.includes(now)) cross(id); else set(idx(id));
    setStep(n === JOURNEY.length - 1 ? null : n);
  };
  useEffect(() => {
    if (step === null) return;
    const t = setTimeout(() => go(step + 1), live.current.mins * 60000);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // picking a mode by hand (or anything else changing the mode) ends the journey
  useEffect(() => { if (step !== null && effectId !== JOURNEY[step]) setStep(null); }, [effectId, step]);
  const stop = () => setStep(null);
  return { on: step !== null, step, stop, toggle: () => (step === null ? go(0) : stop()) };
};
