import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MonitorOff } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";

// Round 216: the whole page goes completely black; sound and timers carry on; any tap, click or key brings it back
// registered at import so it runs before every other key and pointer handler on the page
let wakeScreen = null;
let armedAt = 0;
const EVENTS = ["pointerdown", "pointerup", "click", "keydown", "keyup", "touchstart"];
if (typeof window !== "undefined") {
  EVENTS.forEach((ev) => window.addEventListener(ev, (e) => {
    if (!window.__screenOff) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if ((ev === "pointerdown" || ev === "keydown") && Date.now() > armedAt) wakeScreen?.();
  }, { capture: true }));
}

export const useScreenOff = () => {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!off) return;
    window.__screenOff = true;
    armedAt = Date.now() + 400;
    // the key or tap that brings the screen back is swallowed, then everything works again
    wakeScreen = () => { wakeScreen = null; setOff(false); setTimeout(() => { window.__screenOff = false; }, 350); };
    return () => { wakeScreen = null; };
  }, [off]);
  return { off, turnOff: () => setOff(true) };
};

export const ScreenOffLayer = ({ off }) => (off ? createPortal(
  <div className="screen-off" aria-label="Screen off. Tap, click or press any key to bring it back." role="button" tabIndex={-1} data-testid="screen-off-layer" />,
  document.body,
) : null);

export const ScreenOffChip = ({ onOff }) => (
  <AudioToggle on={false} onClick={onOff} testId="screen-off-button" ariaLabel="Screen off: turn the page completely black; tap or press any key to bring it back"
    icon={<MonitorOff size={14} />} label="screen off" />
);

// Round 217: a small quiet on-screen button, middle of the right edge, away from the corners
export const ScreenOffCorner = ({ onOff }) => (
  <button type="button" className="screen-off-corner" onClick={onOff} aria-label="Screen off: turn the page completely black" title="screen off" data-testid="screen-off-corner">
    <MonitorOff size={15} /><span>screen off</span>
  </button>
);
