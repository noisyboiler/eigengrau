import { useEffect, useRef } from "react";
import { MoreHorizontal } from "lucide-react";

// Round 198: one small, quiet "more" menu holding all the extras, so only sleep, dream and wake stay on screen
export const MoreMenu = ({ open, setOpen, children }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      // an open panel (legal, guide, drip) handles Esc itself
      if (e.key === "Escape" && !(window.__modals > 0)) { e.stopImmediatePropagation(); setOpen(false); }
    };
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target) && !e.target.closest(".legal-backdrop")) setOpen(false);
    };
    window.__moreOpen = true;
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
      setTimeout(() => { window.__moreOpen = false; }, 0);
    };
  }, [open, setOpen]);
  return (
    <div className="more" ref={ref}>
      <button type="button" className="more-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="more-panel" data-testid="more-button">
        <MoreHorizontal size={14} /> more
      </button>
      <div id="more-panel" className="more-panel" data-open={open} role="region" aria-label="More options" data-testid="more-panel">
        {children}
      </div>
    </div>
  );
};
