import { useEffect, useRef } from "react";

const SKIP = "button, a, input, textarea, select, label, [role='dialog'], [role='slider'], .more-panel, .legal-panel, .kind-line form, .screen-off";

// Round 217: two taps or clicks within 350ms, close together, on empty screen
export const useDoubleTap = (fn) => {
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    let last = null;
    const up = (e) => {
      if (window.__screenOff || window.__modals > 0 || window.__moreOpen || e.target.closest?.(SKIP)) { last = null; return; }
      const now = Date.now();
      if (last && now - last.t < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) {
        last = null;
        cb.current();
        return;
      }
      last = { t: now, x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
};
