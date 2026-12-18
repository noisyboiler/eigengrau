import { useEffect, useState } from "react";

// Round 189: a dedicated charity footer; more charities can be added to this list
export const CHARITIES = [
  ["The Sleep Charity", "https://thesleepcharity.org.uk/", "charity-sleep-charity-link"],
  ["Mind", "https://www.mind.org.uk/", "charity-mind-link"],
  ["Sleep Action", "https://sleepaction.org/", "charity-sleep-action-link"],
  ["The Sleep Society", "https://www.sleepsociety.org.uk/", "charity-sleep-society-link"],
];

// Round 194: one charity per visit, with a kind line about their work
const LINES = {
  "charity-sleep-charity-link": "helps children, young people and adults sleep better, with advice and a National Sleep Helpline.",
  "charity-mind-link": "offers information and support so no one has to face a mental health problem alone.",
  "charity-sleep-action-link": "gives practical sleep support and training to children, families and the people who care for them.",
  "charity-sleep-society-link": "promotes research and education into sleep and sleep disorders, for everyone's health.",
};
const KEY = "eigengrau-charity-visit";
const pick = () => {
  try {
    const n = (Number(localStorage.getItem(KEY)) || 0) + 1;
    localStorage.setItem(KEY, String(n));
    return n % CHARITIES.length;
  } catch {
    return Math.floor(Math.random() * CHARITIES.length);
  }
};
const START = pick();

// Round 352: the footer line starts hidden, first fades in after the about text has gone, stays ~20 s,
// fades out, rests ~40 s hidden, then returns with the next charity; each fade takes 6 s (CSS)
const FADE = 6000, SHOWN = 20000, HIDDEN = 40000, FIRST_DELAY = 3000;
const useCharityCycle = (on) => {
  const [state, setState] = useState({ shown: !on, i: START });
  useEffect(() => {
    if (!on) return;
    const k = () => window.__charityScale || 1;
    // the about text reports "off" for a moment on load, so wait until it has really been seen and then gone
    let t, started = false, seen = !!window.__aboutOn;
    const show = () => { setState((s) => ({ shown: true, i: s.i })); t = setTimeout(hide, (FADE + SHOWN) * k()); };
    const hide = () => { setState((s) => ({ ...s, shown: false })); t = setTimeout(next, (FADE + HIDDEN) * k()); };
    const next = () => { setState((s) => ({ shown: s.shown, i: (s.i + 1) % CHARITIES.length })); show(); };
    const start = () => { if (started || !seen) return; started = true; t = setTimeout(show, FIRST_DELAY * k()); };
    const onAbout = (e) => { if (e.detail) seen = true; else start(); };
    window.addEventListener("about:state", onAbout);
    return () => { clearTimeout(t); window.removeEventListener("about:state", onAbout); };
  }, [on]);
  return state;
};

export const CharityFooter = ({ inline = false, cycle = false }) => {
  const { shown, i } = useCharityCycle(cycle);
  const [name, href, id] = CHARITIES[i];
  return (
    <nav className={inline ? "charity-footer cf-inline" : "charity-footer"} aria-label="Charity spotlight" title={`${name} ${LINES[id]}`}
      data-shown={shown} data-testid="charity-footer">
      <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={shown ? 0 : -1} data-testid={id}>{name}</a>
      <span className="cf-line" data-testid="charity-spotlight-line">{LINES[id]}</span>
    </nav>
  );
};
