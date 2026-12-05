import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { AudioToggle } from "@/AudioToggle";
import { CharityFooter } from "@/CharityFooter";
import { LegalLink } from "@/Legal";
import { AboutSoundLine } from "@/SoundHint";

const SHOW_MS = 2500 + 20000 + 2500;

const SEEN_KEY = "eigengrau-about-seen";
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
export const AboutText = ({ muted }) => {
  const [n, setN] = useState(0);
  const [instant, setInstant] = useState(false);
  useEffect(() => {
    const f = () => { setInstant(false); setN(Date.now()); };
    window.addEventListener("about:show", f);
    // Round 252: on a visitor's very first visit the about text shows once by itself
    // Round 269: and it appears instantly
    if (!localStorage.getItem(SEEN_KEY)) { localStorage.setItem(SEEN_KEY, "1"); setInstant(true); setN(Date.now()); }
    return () => window.removeEventListener("about:show", f);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("about:state", { detail: n > 0 }));
    if (!n) return;
    // stays while the legal & privacy panel is open
    const close = () => (window.__modals > 0 ? (t = setTimeout(close, 1000)) : setN(0));
    let t = setTimeout(close, SHOW_MS);
    return () => clearTimeout(t);
  }, [n]);
  return n > 0 && createPortal(
    <div key={n} className="about-copy" data-instant={instant} role="status" data-testid="about-copy">
      <p>
        Eigengrau is a quiet, atmospheric experience for those who cannot sleep. This is a dreamlike interactive space that turns your strange experiences of sleeplessness into something to explore and not to be afraid of anymore.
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
