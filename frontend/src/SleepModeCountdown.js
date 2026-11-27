import { useEffect, useState } from "react";
import { fmtLeft } from "@/SleepFade";

const MS = 60 * 60 * 1000;

export const useSleepModeCountdown = (active) => {
  const [left, setLeft] = useState(MS);
  useEffect(() => {
    if (!active) return;
    const total = MS * (window.__sleepModeScale || 1);
    const end = Date.now() + total;
    const tick = () => { const l = Math.max(0, end - Date.now()); setLeft(l); window.__sleepModeLeft = l; };
    tick();
    const id = setInterval(tick, 500);
    return () => { clearInterval(id); setLeft(MS); };
  }, [active]);
  return { left, done: active && left === 0 };
};

export const SleepModeCountdown = ({ left }) => (
  <div className="sleep-mode-countdown" data-testid="sleep-mode-countdown" aria-live="off">
    <span className="smc-label">{left > 0 ? "sound off in" : "sound off"}</span>
    {left > 0 && <span className="smc-time" data-testid="sleep-mode-countdown-time">{fmtLeft(left)}</span>}
  </div>
);
