import { useEffect, useRef, useState } from "react";
import { ACID_MODES, EFFECTS, MORNING_MODES, idx } from "@/src/data";

// Journey.js (Round 263 / 271): every sleepless mode from Eigengrau, then every morning mode, ending on You Made It (never the sleep countdown's Milky Way)
const NIGHT = EFFECTS.filter((e) => e.id !== "milkyway" && !ACID_MODES.includes(e.id) && !MORNING_MODES.includes(e.id)).map((e) => e.id);
const MORNING = EFFECTS.filter((e) => MORNING_MODES.includes(e.id)).map((e) => e.id);
export const JOURNEY = [...NIGHT, ...MORNING];

// Round 265: minutes per mode (1, 2, 3 or 5); read as each mode starts, so a change mid-journey applies from the next mode
export const useJourney = ({ effectId, setIndex, goSide, mins, onEnd }: { effectId: string; setIndex: (i: number) => void; goSide: (id: string) => void; mins: number; onEnd: () => void }) => {
  const [step, setStep] = useState<number | null>(null);
  const live = useRef({ effectId, setIndex, goSide, mins, onEnd });
  live.current = { effectId, setIndex, goSide, mins, onEnd };
  const go = (n: number) => {
    const id = JOURNEY[n], { effectId: now, setIndex: set, goSide: cross } = live.current;
    // the night -> morning crossing uses the gentle morning fade; other steps the usual mode fade
    if (MORNING_MODES.includes(id) && !MORNING_MODES.includes(now)) cross(id); else set(idx(id));
    setStep(n);
  };
  useEffect(() => {
    if (step === null) return;
    // Round 271: after You Made It has had its time, the whole app fades out
    const last = step === JOURNEY.length - 1;
    const t = setTimeout(() => (last ? (setStep(null), live.current.onEnd()) : go(step + 1)), ((globalThis as any).__journeyMs as number) || live.current.mins * 60000);
    return () => clearTimeout(t);
  }, [step]);
  // picking a mode by hand (or anything else changing the mode) ends the journey
  useEffect(() => { if (step !== null && effectId !== JOURNEY[step]) setStep(null); }, [effectId, step]);
  const stop = () => setStep(null);
  return { on: step !== null, step, stop, toggle: () => (step === null ? go(0) : stop()) };
};
