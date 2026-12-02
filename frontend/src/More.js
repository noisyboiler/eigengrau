import { useEffect, useRef } from "react";

// Round 244: "more..." under the mode list holds every other option, plus the charity, visitor count and legal links
export const MoreMenu = ({ open, setOpen, children }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      // an open panel (legal, guide, drip) handles Esc itself
      if (e.key === "Escape" && !(window.__modals > 0) && !document.fullscreenElement) { e.stopImmediatePropagation(); setOpen(false); }
    };
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target) && !e.target.closest(".legal-backdrop")) setOpen(false);
    };
    window.__moreOpen = true;
    // inside a scrolling side column, bring the whole panel into view above the column's soft bottom fade
    const side = ref.current?.closest(".side");
    let raf = 0;
    const reveal = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!ref.current) return;
        const r = ref.current.getBoundingClientRect(), sr = side.getBoundingClientRect();
        const toTop = side.scrollTop + r.top - sr.top - 4, toBottom = side.scrollTop + r.bottom - sr.bottom + 30;
        side.scrollTo({ top: Math.max(0, Math.min(toTop, toBottom)), behavior: "smooth" });
      });
    };
    // statuses (SLEEP countdown, drift stop, guide) appearing above the panel push it down: reveal it again
    const mo = side && new MutationObserver(reveal);
    if (side) { reveal(); mo.observe(side, { childList: true }); }
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      cancelAnimationFrame(raf);
      mo?.disconnect();
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
      setTimeout(() => { window.__moreOpen = false; }, 0);
    };
  }, [open, setOpen]);
  return (
    <div className="more" ref={ref}>
      <button type="button" className="guide-link more-link" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="more-panel" data-testid="more-button">more...</button>
      <div id="more-panel" className="more-panel" data-open={open} role="region" aria-label="More options" data-testid="more-panel">
        {children}
      </div>
    </div>
  );
};
