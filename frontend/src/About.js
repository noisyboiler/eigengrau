import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";
import { CharityFooter } from "@/CharityFooter";
import { LegalLink } from "@/Legal";
import { AboutSoundLine } from "@/SoundHint";

const SHOW_MS = 15500; // Round 277: on screen for 13 s, then a gentle 2.5 s fade

// Round 316: as the about text fades, "look away" (Round 331) fades in faintly where it was, then away; never over the UI
const AVOID = ".side .ml-item, .side .ml-faded-note, .dawn-note, .sky-time, .side-switch, .sky-arc, .hud-bottom .modal-link, .hud-bottom[data-modal=open] .modal-sheet, .sound-hint, .nhs-mode-link, .eigengrau-mark";
const clashes = (el) => {
  const r = el.getBoundingClientRect();
  return [...document.querySelectorAll(AVOID)].some((o) => {
    if (!o.checkVisibility?.({ visibilityProperty: true }) || o.closest("[aria-hidden=true]")) return false;
    const q = o.getBoundingClientRect();
    return q.width > 0 && q.left < r.right + 8 && q.right > r.left - 8 && q.top < r.bottom + 8 && q.bottom > r.top - 8;
  });
};
const YourTime = ({ at, onDone }) => {
  const ref = useRef(null);
  useEffect(() => {
    // if the about text's spot is taken (small phones), try lower down before giving up
    const el = ref.current;
    for (let y = at.y; el && clashes(el) && y < window.innerHeight - 60; y += 24) el.style.top = `${y}px`;
    const check = () => { if (ref.current && clashes(ref.current)) onDone(); };
    check();
    const iv = setInterval(check, 400);
    const t = setTimeout(onDone, 13000);
    return () => { clearInterval(iv); clearTimeout(t); };
  }, [onDone]); // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <p ref={ref} className="your-time" aria-hidden="true" style={{ left: at.x, top: at.y }} data-testid="your-time-line">look away</p>,
    document.body,
  );
};

export const showAbout = () => window.dispatchEvent(new Event("about:show"));

// shared "on" state for every about button
const useAboutOn = () => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = (e) => setOn(e.detail);
    window.addEventListener("about:state", f);
    return () => window.removeEventListener("about:state", f);
  }, []);
  return on;
};

// the one about text, opened by any about button or the A key
export const AboutText = ({ muted, modeId }) => {
  const [n, setN] = useState(0);
  const [first, setFirst] = useState(false);
  const [line, setLine] = useState(null);
  const spot = useRef(null);
  const wasOn = useRef(false);
  useEffect(() => {
    if (n) { wasOn.current = true; setLine(null); return; }
    if (wasOn.current && spot.current && !window.__modalOpen) setLine(spot.current);
    wasOn.current = false;
  }, [n]);
  const hideLine = useRef(() => setLine(null)).current;
  useEffect(() => {
    const f = () => { setFirst(false); setN(Date.now()); };
    window.addEventListener("about:show", f);
    // Round 284: opening modal options closes the about text, so the two never overlap
    const h = () => { wasOn.current = false; setLine(null); setN(0); };
    window.addEventListener("about:hide", h);
    // Round 275: every visit shows the about text by itself, at once, and it stays until it is clicked
    setFirst(true);
    setN(Date.now());
    return () => { window.removeEventListener("about:show", f); window.removeEventListener("about:hide", h); };
  }, []);
  useEffect(() => {
    window.__aboutOn = n > 0;
    window.dispatchEvent(new CustomEvent("about:state", { detail: n > 0 }));
    if (!n) return;
    // stays while the legal & privacy panel is open
    const close = () => (window.__modals > 0 ? (t = setTimeout(close, 1000)) : setN(0));
    let t = setTimeout(close, SHOW_MS);
    return () => clearTimeout(t);
  }, [n, first]);
  // Round 279: the mode options stay hidden while the about text shows, and fade in as it fades out
  useEffect(() => {
    if (!n) return;
    const b = document.body;
    b.dataset.about = "on";
    const ft = setTimeout(() => { b.dataset.about = "fade"; }, SHOW_MS - 2500);
    return () => {
      clearTimeout(ft);
      b.dataset.about = "fade";
      setTimeout(() => { if (b.dataset.about === "fade") delete b.dataset.about; }, 2600);
    };
  }, [n]);
  // Round 276: picking any mode closes it
  const lastMode = useRef(modeId);
  useEffect(() => { if (modeId !== lastMode.current) { lastMode.current = modeId; setN(0); } }, [modeId]);
  // clicking the about text removes it (its links still work); a tap over a mode in the list picks that mode too
  const dismiss = (e) => {
    if (e.target.closest("a, button")) return;
    const card = e.currentTarget;
    const under = document.elementsFromPoint(e.clientX, e.clientY).find((el) => !card.contains(el) && el.closest(".ml-item"));
    setN(0);
    under?.closest(".ml-item").click();
  };
  const measure = (el) => { if (el) { const r = el.getBoundingClientRect(); spot.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } };
  if (!n) return line && <YourTime at={line} onDone={hideLine} />;
  return createPortal(
    <div key={n} className="about-copy" data-instant={first} data-first={first} role="status" data-testid="about-copy">
      <p ref={measure} onClick={dismiss} title="tap to close" data-testid="about-text">
        {/* Round 332: shown on two lines, read as one sentence */}
        <span className="sr-only">Eigengrau is a peaceful, atmospheric experience for those who cannot sleep.</span>
        <span aria-hidden="true" className="about-line" data-testid="about-text-line-1">Eigengrau is a peaceful,</span>
        <span aria-hidden="true" className="about-line" data-testid="about-text-line-2">atmospheric experience for those who cannot sleep.</span>
      </p>
      {/* Round 264: the charity spotlight and legal & privacy live here now, small and quiet */}
      <AboutSoundLine muted={muted} />
      <div className="about-links" data-testid="about-links">
        <CharityFooter inline />
        <LegalLink />
      </div>
    </div>,
    document.body,
  );
};

export const About = () => {
  const on = useAboutOn();
  return <AudioToggle on={on} onClick={showAbout} testId="about-link" ariaLabel="About Eigengrau" icon={<Info size={14} />} label="eigengrau" />;
};

// top-left pill, same style as full screen / wake up
export const AboutCorner = () => {
  const on = useAboutOn();
  return (
    <button type="button" className="fs-link fs-corner about-corner" data-on={on} aria-pressed={on} onClick={showAbout} data-testid="about-top-button">
      <Info size={13} /> eigengrau
    </button>
  );
};

// Round 214: a quiet "eigengrau" mark that never hides, bottom centre on both sides
export const AboutMark = () => {
  const on = useAboutOn();
  return (
    <button type="button" className="eigengrau-mark" data-on={on} aria-pressed={on} onClick={showAbout} aria-label="eigengrau: show the about text" data-testid="eigengrau-mark">
      eigengrau
    </button>
  );
};
