import { useEffect, useRef, useState } from "react";
import { engine } from "@/src/audio/engine";

// SleepFade.js: the SLEEP timer fades all sound and the picture to black over the chosen minutes
export const useSleepFade = ({ active, mins, endsAt, onTick, onDone }: { active: boolean; mins: number; endsAt?: number; onTick: (ms: number) => void; onDone: () => void }) => {
  const [op, setOp] = useState(0);
  const [night, setNight] = useState(0);
  const opRef = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  const tickRef = useRef(onTick);
  tickRef.current = onTick;
  const secs = mins * 60;
  useEffect(() => {
    if (!active) return;
    const from = opRef.current, start = Date.now();
    const total = endsAt ? Math.max(0, endsAt - start) : secs * 1000 * (1 - from), end = start + total;
    engine.rampOut(0, total / 1000);
    let lullaby = false;
    const tick = () => {
      const f = total ? Math.min(1, (Date.now() - start) / total) : 1;
      opRef.current = from + (1 - from) * f;
      setOp(opRef.current);
      const left = Math.max(0, end - Date.now());
      tickRef.current(left);
      setNight(left > 0 && left <= 30000 ? Math.sin(Math.PI * (1 - left / 30000)) : 0);
      if (!lullaby && left > 0 && left <= 60000) {
        lullaby = true;
        engine.playOnce("lullaby", Math.min(1, Math.max(0.15, engine.outValue() * 4)), true);
      }
      if (f < 1) return;
      clearInterval(id);
      done.current?.();
    };
    const id = setInterval(tick, 500);
    tick();
    return () => clearInterval(id);
  }, [active, secs, endsAt]);
  useEffect(() => {
    if (active) return;
    // waking: sound settles back to normal, the black lifts
    if (opRef.current > 0) engine.rampOut(1, 2);
    opRef.current = 0;
    setOp(0);
    setNight(0);
  }, [active]);
  return { op, night };
};

// SleepModeCountdown.js: the "Sleep" (Milky Way) mode turns sound off after the SLEEP length
export const useSleepModeCountdown = (active: boolean, mins: number) => {
  const total = mins * 60000;
  const start = useRef(0);
  if (!active) start.current = 0;
  else if (!start.current) start.current = Date.now();
  const endsAt = start.current + total;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    if (!active) return;
    const tick = () => setLeft(Math.max(0, endsAt - Date.now()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active, endsAt]);
  return { left: active ? left : total, done: active && left === 0, endsAt };
};
