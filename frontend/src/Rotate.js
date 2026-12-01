import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";
import { AudioToggle } from "@/AudioToggle";

export const INDEFINITE = 61;
const KEY = "sleep-site-rotate-mins";
const OLD_KEY = "sleep-site-rotate-secs";

// minutes 1-60, or 61 = indefinite; old seconds settings become the nearest minute
const loadMins = () => {
  const m = Number(localStorage.getItem(KEY));
  if (m >= 1 && m <= INDEFINITE) return m;
  const old = Number(localStorage.getItem(OLD_KEY));
  if (!old) return 2;
  const v = old >= 1020 ? INDEFINITE : Math.min(60, Math.max(1, Math.round(old / 60)));
  localStorage.setItem(KEY, String(v));
  localStorage.removeItem(OLD_KEY);
  return v;
};

// Round 203: morning = true cycles only the morning modes, and pauses on the sleepless side
export const useRotate = ({ index, setIndex, acid, stopped, sleep, morning = false }) => {
  const key = morning ? "sleep-site-morning-rotate-mins" : KEY;
  const [on, setOn] = useState(false);
  const [mins, setMinsRaw] = useState(() => (morning ? Math.min(INDEFINITE, Math.max(1, Number(localStorage.getItem(key)) || 2)) : loadMins()));
  const setMins = (v) => { setMinsRaw(v); localStorage.setItem(key, String(v)); };
  const elapsed = useRef(0);
  const live = useRef({});
  live.current = { index, acid, sleep, mins };
  useEffect(() => { elapsed.current = 0; }, [index, on, mins]);
  useEffect(() => {
    if (!on || stopped) return;
    const id = setInterval(() => {
      const { index: i, acid: a, sleep: s, mins: total } = live.current;
      if (!morning && EFFECTS[i].id === "milkyway") { setOn(false); return; }
      // each cycle pauses on the other side and carries on when you come back
      if (MORNING_MODES.includes(EFFECTS[i].id) !== morning) return;
      if (total >= INDEFINITE) { window.__rotateLeft = null; return; }
      // hold still while a panel or the kind-line form is open
      if (window.__modals > 0) return;
      elapsed.current += 1000 * (window.__rotateScale || 1);
      window.__rotateLeft = Math.max(0, total * 60000 - elapsed.current);
      if (elapsed.current < total * 60000) return;
      let n = i;
      do n = (n + 1) % EFFECTS.length;
      while (morning ? !MORNING_MODES.includes(EFFECTS[n].id) : (!a && ACID_MODES.includes(EFFECTS[n].id)) || MORNING_MODES.includes(EFFECTS[n].id) || (s && EFFECTS[n].id === "parasomnia"));
      setIndex(n);
      if (EFFECTS[n].id === "milkyway") setOn(false);
      window.__rotations = (window.__rotations || 0) + 1;
    }, 1000);
    return () => clearInterval(id);
  }, [on, stopped, setIndex, morning]);
  const toggle = () => {
    if (!on && !morning) setIndex(0);
    setOn(!on);
  };
  return { on, toggle, mins, setMins };
};

export const RotateControl = ({ rotate, prefix = "rotate", label = "dream", className = "" }) => (
  <div className={`rotate-control ${className}`} data-on={rotate.on} data-testid={`${prefix}-control`}>
    <AudioToggle on={rotate.on} onClick={rotate.toggle} testId={`${prefix}-button`} ariaLabel={prefix === "rotate" ? "Rotate through all modes" : "Slowly cycle through the morning modes"}
      icon={<RefreshCw size={14} />} label={label} />
    {rotate.on && (
      <div className="rotate-panel" data-testid={`${prefix}-panel`}>
        <span className="rotate-value" data-testid={`${prefix}-interval-value`}>{rotate.mins >= INDEFINITE ? "indefinite" : `every ${rotate.mins} min`}</span>
        <Slider className="rotate-slider" min={1} max={INDEFINITE} step={1} value={[rotate.mins]} onValueChange={([v]) => rotate.setMins(v)}
          aria-label="How often rotate moves to the next mode" data-testid={`${prefix}-slider`} />
        <div className="rotate-scale"><span>1 min</span><span>60 min</span><span>∞</span></div>
      </div>
    )}
  </div>
);
