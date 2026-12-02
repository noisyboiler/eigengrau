import { useEffect, useRef, useState } from "react";
import { ACID_MODES, EFFECTS, GUIDE, MORNING_MODES } from "@/src/data";
import { useStored } from "./useStored";

export const INDEFINITE = 61;

// Rotate.js: "dream" cycles the sleepless modes, "morning dream" the morning modes
export const useRotate = ({ index, setIndex, acid = false, sleep = false, morning = false, modalOpen = false }:
  { index: number; setIndex: (i: number) => void; acid?: boolean; sleep?: boolean; morning?: boolean; modalOpen?: boolean }) => {
  const [on, setOn] = useState(false);
  const [mins, setMins] = useStored<number>(morning ? "sleep-site-morning-rotate-mins" : "sleep-site-rotate-mins", 2, (v) => v >= 1 && v <= INDEFINITE);
  const elapsed = useRef(0);
  const live = useRef({ index, acid, sleep, mins, modalOpen });
  live.current = { index, acid, sleep, mins, modalOpen };
  useEffect(() => { elapsed.current = 0; }, [index, on, mins]);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const { index: i, acid: a, sleep: s, mins: total, modalOpen: m } = live.current;
      if (!morning && EFFECTS[i].id === "milkyway") { setOn(false); return; }
      if (MORNING_MODES.includes(EFFECTS[i].id) !== morning) return;
      if (total >= INDEFINITE || m) return;
      elapsed.current += 1000;
      if (elapsed.current < total * 60000) return;
      let n = i;
      do n = (n + 1) % EFFECTS.length;
      while (morning ? !MORNING_MODES.includes(EFFECTS[n].id) : (!a && ACID_MODES.includes(EFFECTS[n].id)) || MORNING_MODES.includes(EFFECTS[n].id) || (s && EFFECTS[n].id === "parasomnia"));
      setIndex(n);
      if (EFFECTS[n].id === "milkyway") setOn(false);
    }, 1000);
    return () => clearInterval(id);
  }, [on, setIndex, morning]);
  const toggle = () => {
    if (!on && !morning) setIndex(0);
    setOn(!on);
  };
  return { on, toggle, mins, setMins };
};

// Guide.js: the guided night, about 3 minutes per part, resting on Dawn Chorus at the end
export const useGuide = ({ goSide, effectId, rotate }: { goSide: (id: string) => void; effectId: string; rotate: { on: boolean; toggle: () => void } }) => {
  const [step, setStep] = useState(-1);
  const live = useRef({ goSide, rotate });
  live.current = { goSide, rotate };
  const go = (n: number) => {
    if (n >= GUIDE.length) { setStep(-1); return; }
    setStep(n);
    live.current.goSide(GUIDE[n].id);
  };
  const start = () => {
    if (live.current.rotate.on) live.current.rotate.toggle();
    go(0);
  };
  useEffect(() => {
    if (step < 0) return;
    const t = setTimeout(() => go(step + 1), GUIDE[step].mins * 60000);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (step >= 0 && effectId !== GUIDE[step].id) setStep(-1);
  }, [effectId, step]);
  return { step, active: step >= 0, start, end: () => setStep(-1) };
};
