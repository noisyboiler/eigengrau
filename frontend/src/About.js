import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";
import { CharityFooter } from "@/CharityFooter";
import { LegalLink } from "@/Legal";
import { AboutSoundLine } from "@/SoundHint";

const SHOW_MS = 15500; // Round 277: on screen for 13 s, then a gentle 2.5 s fade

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
  useEffect(() => {
    const f = () => { setFirst(false); setN(Date.now()); };
    window.addEventListener("about:show", f);
    // Round 284: opening modal options closes the about text, so the two never overlap
    const h = () => setN(0);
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
  return n > 0 && createPortal(
    <div key={n} className="about-copy" data-instant={first} data-first={first} role="status" data-testid="about-copy">
      <p onClick={dismiss} title="tap to close" data-testid="about-text">
        Eigengrau is a peaceful, atmospheric experience for those who cannot sleep. This is a dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore.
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
