import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { EFFECTS } from "@/effects";
import { CHARITIES } from "@/CharityFooter";

// Round 188: a guided night, gently from the sleepless modes through to the morning modes
export const GUIDE = [
  // Round 221: the owner's own order of a sleepless night
  { id: "dream", mins: 3 },
  { id: "paralysis", mins: 3 },
  { id: "exploding", mins: 3 },
  { id: "dreaming", mins: 3 },
  { id: "chorus", mins: 3 },
];
const nameOf = (id) => EFFECTS.find((e) => e.id === id)?.name || id;
const total = GUIDE.reduce((a, s) => a + s.mins, 0);

export const useGuide = ({ goSide, effectId, rotate }) => {
  const [step, setStep] = useState(-1);
  const live = useRef({});
  live.current = { goSide, rotate };
  const go = (n) => {
    if (n >= GUIDE.length) { setStep(-1); return; }
    setStep(n);
    live.current.goSide(GUIDE[n].id);
  };
  const start = () => {
    if (live.current.rotate.on) live.current.rotate.toggle();
    window.gtag?.("event", "guided_night_start");
    go(0);
  };
  useEffect(() => {
    if (step < 0) return;
    const t = setTimeout(() => go(step + 1), GUIDE[step].mins * 60000 * (window.__guideScale || 1));
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // choosing another mode by hand (or wake up / sleep) ends the guide
  useEffect(() => {
    if (step >= 0 && effectId !== GUIDE[step].id) setStep(-1);
  }, [effectId, step]);
  window.__guide = step;
  return { step, active: step >= 0, start, end: () => setStep(-1) };
};

const Intro = ({ onStart, onClose }) => (
  <div className="legal-backdrop" onClick={onClose} data-testid="guide-backdrop">
    <section className="legal-panel guide-panel" role="dialog" aria-modal="true" aria-label="Guided night" onClick={(e) => e.stopPropagation()} data-testid="guide-panel">
      <button type="button" className="legal-close" onClick={onClose} aria-label="Close" data-testid="guide-close-button"><X size={16} /></button>
      <h2>guided night</h2>
      <p>A gentle journey of about {total} minutes, following the path a real sleepless night takes: lying awake, sleep paralysis, the sudden bang of exploding head syndrome, at last dreaming, and then the dawn chorus. Each part fades into the next on its own, and it rests on the dawn chorus at the end. Pick any mode or press morning modes to leave the guide at any time.</p>
      <ol className="guide-steps">
        {GUIDE.map((s) => <li key={s.id}>{nameOf(s.id)}</li>)}
      </ol>
      <p className="guide-donate">If you'd like, you can support one of these charities helping people with sleep and mental health. This is completely optional.</p>
      <div className="guide-charities">
        {CHARITIES.map(([name, href, id]) => (
          <a key={id} className="guide-btn guide-btn-soft" href={href} target="_blank" rel="noopener noreferrer" data-testid={`guide-${id}`}>{name}</a>
        ))}
      </div>
      <div className="guide-actions">
        <button type="button" className="guide-btn" onClick={onStart} data-testid="guide-start-button">start guided night</button>
      </div>
    </section>
  </div>
);

// the running status stays on screen; the start button lives in the "more" menu (Round 198)
export const GuideStatus = ({ guide }) => (guide.active ? (
  <div className="guide-status" data-testid="guide-status">
    <span>guided night · {guide.step + 1} of {GUIDE.length} · {nameOf(GUIDE[guide.step].id)}</span>
    <button type="button" onClick={guide.end} data-testid="guide-end-button">end</button>
  </div>
) : null);

export const GuideControl = ({ guide }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // a count of open panels, so Esc closes only the top one (Round 198)
    window.__modals = (window.__modals || 0) + 1;
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); setOpen(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); setTimeout(() => { window.__modals -= 1; }, 0); };
  }, [open]);
  return (
    <>
      {!guide.active && <button type="button" className="guide-link" onClick={() => setOpen(true)} data-testid="guide-button">guided night</button>}
      {open && createPortal(<Intro onClose={() => setOpen(false)} onStart={() => { setOpen(false); guide.start(); }} />, document.body)}
    </>
  );
};
