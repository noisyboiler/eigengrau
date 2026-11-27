import { useEffect, useRef, useState } from "react";
import { fmtLeft } from "@/SleepFade";

// Now Sleep countdown, length set by the SLEEP slider (mins)
export const useSleepModeCountdown = (active, mins) => {
  const total = mins * 60000 * (window.__sleepModeScale || 1);
  const start = useRef(0);
  if (!active) start.current = 0;
  else if (!start.current) start.current = Date.now();
  const endsAt = start.current + total;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    if (!active) return;
    const tick = () => { const l = Math.max(0, endsAt - Date.now()); setLeft(l); window.__sleepModeLeft = l; };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active, endsAt]);
  return { left: active ? left : total, done: active && left === 0, endsAt };
};

export const SleepModeCountdown = ({ left }) => (
  <div className="sleep-mode-countdown" data-testid="sleep-mode-countdown" aria-live="off">
    <span className="smc-label">{left > 0 ? "sound off in" : "sound off"}</span>
    {left > 0 && <span className="smc-time" data-testid="sleep-mode-countdown-time">{fmtLeft(left)}</span>}
  </div>
);
