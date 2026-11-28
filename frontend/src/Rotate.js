import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { EFFECTS, ACID_MODES } from "@/effects";
import { AudioToggle } from "@/AudioToggle";

export const INDEFINITE = 1020;
const KEY = "sleep-site-rotate-secs";

export const useRotate = ({ index, setIndex, acid, stopped, sleep }) => {
  const [on, setOn] = useState(false);
  const [secs, setSecsRaw] = useState(() => {
    const v = Number(localStorage.getItem(KEY));
    return v >= 60 && v <= INDEFINITE ? v : 120;
  });
  const setSecs = (v) => { setSecsRaw(v); localStorage.setItem(KEY, String(v)); };
  const elapsed = useRef(0);
  const live = useRef({});
  live.current = { index, acid, sleep, secs };
  useEffect(() => { elapsed.current = 0; }, [index, on, secs]);
  useEffect(() => {
    if (!on || stopped) return;
    const id = setInterval(() => {
      const { index: i, acid: a, sleep: s, secs: total } = live.current;
      if (EFFECTS[i].id === "milkyway") { setOn(false); return; }
      if (total >= INDEFINITE) { window.__rotateLeft = null; return; }
      elapsed.current += 1000 * (window.__rotateScale || 1);
      window.__rotateLeft = Math.max(0, total * 1000 - elapsed.current);
      if (elapsed.current < total * 1000) return;
      let n = i;
      do n = (n + 1) % EFFECTS.length;
      while ((!a && ACID_MODES.includes(EFFECTS[n].id)) || (s && EFFECTS[n].id === "parasomnia"));
      setIndex(n);
      if (EFFECTS[n].id === "milkyway") setOn(false);
      window.__rotations = (window.__rotations || 0) + 1;
    }, 1000);
    return () => clearInterval(id);
  }, [on, stopped, setIndex]);
  const toggle = () => {
    if (!on) setIndex(0);
    setOn(!on);
  };
  return { on, toggle, secs, setSecs };
};

export const RotateControl = ({ rotate }) => (
  <div className="rotate-control" data-on={rotate.on} data-testid="rotate-control">
    <AudioToggle on={rotate.on} onClick={rotate.toggle} testId="rotate-button" ariaLabel="Rotate through all modes"
      icon={<RefreshCw size={14} />} label="cycle through sleepless modes and end with sleep" />
    {rotate.on && (
      <div className="rotate-panel" data-testid="rotate-panel">
        <span className="rotate-value" data-testid="rotate-interval-value">{rotate.secs >= INDEFINITE ? "indefinite" : `every ${rotate.secs}s`}</span>
        <Slider className="rotate-slider" min={60} max={INDEFINITE} step={20} value={[rotate.secs]} onValueChange={([v]) => rotate.setSecs(v)}
          aria-label="How often rotate moves to the next mode" data-testid="rotate-slider" />
        <div className="rotate-scale"><span>60s</span><span>1000s</span><span>∞</span></div>
      </div>
    )}
  </div>
);
