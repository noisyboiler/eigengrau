import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

const host = () => window.location.hostname.replace(/^www\./, "") || "eigengrau.life";
const isSafari = () => /Apple/.test(navigator.vendor || "") && !/CriOS|FxiOS|EdgiOS|Chrome/.test(navigator.userAgent);
const isFirefox = () => /Firefox|FxiOS/.test(navigator.userAgent);

// Round 269: the follow-up for browsers that keep the sound blocked, worded for each browser
export const stillSilentText = () => {
  if (isSafari()) return `still silent? in Safari, open Settings for ${host()} and set Auto-Play to "Allow All Auto-Play"`;
  if (isFirefox()) return `still silent? click the icon left of the address bar and allow audio autoplay for ${host()}`;
  return `still silent? click the icon left of the address bar, open Site settings and set Sound to "Allow" for ${host()}`;
};
export const HEAR_TEXT = "to hear eigengrau: click or tap anywhere, or press any key";

// true while the browser holds the sound back; "stubborn" once it has stayed blocked after a tap or a few seconds
export const useSoundBlocked = () => {
  const [blocked, setBlocked] = useState(false);
  const [stubborn, setStubborn] = useState(false);
  useEffect(() => {
    const { ctx } = getAudio();
    const check = () => setBlocked(ctx.state !== "running");
    const t = setTimeout(check, 250);
    const late = setTimeout(() => setStubborn(true), 8000);
    const tried = () => setTimeout(() => { if (ctx.state !== "running") setStubborn(true); }, 1200);
    ctx.addEventListener("statechange", check);
    ["pointerdown", "keydown"].forEach((e) => window.addEventListener(e, tried));
    return () => {
      clearTimeout(t); clearTimeout(late);
      ctx.removeEventListener("statechange", check);
      ["pointerdown", "keydown"].forEach((e) => window.removeEventListener(e, tried));
    };
  }, []);
  return { blocked, stubborn };
};

// Round 255 / 269: short, clear instructions while the browser is holding the sound back (inside the about card while it shows)
export const SoundHint = ({ muted }) => {
  const { blocked, stubborn } = useSoundBlocked();
  const [about, setAbout] = useState(!!window.__aboutOn);
  useEffect(() => {
    setAbout(!!window.__aboutOn);
    const f = (e) => setAbout(!!e.detail);
    window.addEventListener("about:state", f);
    return () => window.removeEventListener("about:state", f);
  }, []);
  const show = blocked && !muted && !about;
  return (
    <div className="sound-hint" data-show={show} data-testid="sound-hint" aria-hidden={!show} role="status">
      <span className="sh-main">{HEAR_TEXT}</span>
      {stubborn && <span className="sh-more" data-testid="sound-hint-more">{stillSilentText()}</span>}
    </div>
  );
};

export const AboutSoundLine = ({ muted }) => {
  const { blocked, stubborn } = useSoundBlocked();
  if (!blocked || muted) return null;
  return (
    <span className="about-sound" data-testid="about-sound-hint">
      <span className="sh-main">{HEAR_TEXT}</span>
      {stubborn && <span className="sh-more">{stillSilentText()}</span>}
    </span>
  );
};
