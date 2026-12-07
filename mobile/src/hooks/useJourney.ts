import { useEffect, useRef, useState } from "react";
import { ACID_MODES, EFFECTS, MORNING_MODES, idx } from "@/src/data";

// Journey.js (Round 263 / 271): every sleepless mode from Eigengrau, then every morning mode, ending on You Made It (never the sleep countdown's Milky Way)
const NIGHT = EFFECTS.filter((e) => e.id !== "milkyway" && !ACID_MODES.includes(e.id) && !MORNING_MODES.includes(e.id)).map((e) => e.id);
const MORNING = EFFECTS.filter((e) => MORNING_MODES.includes(e.id)).map((e) => e.id);
export const JOURNEY = [...NIGHT, ...MORNING];

// Round 298: cycle only visits the sides the sky is showing
type Sides = { night: boolean; morning: boolean };
// Round 300: Eigengrau is on both sides, so cycle always starts on it (once)
const openAt = (sides: Sides, n: number) => JOURNEY[n] === "eigengrau" || sides[MORNING_MODES.includes(JOURNEY[n]) ? "morning" : "night"];
const nextOpen = (sides: Sides, from: number) => { for (let n = from; n < JOURNEY.length; n++) if (openAt(sides, n)) return n; return -1; };

// Round 265: minutes per mode (1, 2, 3 or 5); read as each mode starts, so a change mid-journey applies from the next mode
export const useJourney = ({ effectId, setIndex, goSide, mins, onEnd, sides }: { effectId: string; setIndex: (i: number) => void; goSide: (id: string) => void; mins: number; onEnd: () => void; sides: Sides }) => {
  const [step, setStep] = useState<number | null>(null);
  const live = useRef({ effectId, setIndex, goSide, mins, onEnd, sides });
  live.current = { effectId, setIndex, goSide, mins, onEnd, sides };
  const go = (n: number) => {
    const id = JOURNEY[n], { effectId: now, setIndex: set, goSide: cross } = live.current;
    // the night -> morning crossing uses the gentle morning fade; other steps the usual mode fade
    if (MORNING_MODES.includes(id) && !MORNING_MODES.includes(now)) cross(id); else set(idx(id));
    setStep(n);
  };
  useEffect(() => {
    if (step === null) return;
    // Round 271: after the last open mode has had its time, the whole app fades out
    const t = setTimeout(() => {
      const n = nextOpen(live.current.sides, step + 1);
      if (n < 0) { setStep(null); live.current.onEnd(); } else go(n);
    }, ((globalThis as any).__journeyMs as number) || live.current.mins * 60000);
    return () => clearTimeout(t);
  }, [step]);
  // picking a mode by hand (or anything else changing the mode) ends the journey
  useEffect(() => { if (step !== null && effectId !== JOURNEY[step]) setStep(null); }, [effectId, step]);
  const stop = () => setStep(null);
  return { on: step !== null, step, stop, toggle: () => (step === null ? go(Math.max(0, nextOpen(live.current.sides, 0))) : stop()) };
};
