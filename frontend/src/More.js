import { useEffect, useRef } from "react";

// Round 243: a small, quiet "more" at the end of the side options, holding the charity, visitor count and legal links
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
    // inside a scrolling side column, bring the whole panel into view above the column's soft bottom fade
    const side = ref.current?.closest(".side");
    const raf = side && requestAnimationFrame(() => side.scrollTo({ top: side.scrollHeight, behavior: "smooth" }));
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
      setTimeout(() => { window.__moreOpen = false; }, 0);
    };
  }, [open, setOpen]);
  return (
    <div className="more" ref={ref}>
      <button type="button" className="guide-link more-link" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="more-panel" data-testid="more-button">more</button>
      <div id="more-panel" className="more-panel" data-open={open} role="region" aria-label="More options" data-testid="more-panel">
        {children}
      </div>
    </div>
  );
};
