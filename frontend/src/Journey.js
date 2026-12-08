import { useEffect, useRef, useState } from "react";
import { EFFECTS, ACID_MODES, MORNING_MODES } from "@/effects";
import { getAudio } from "@/audio";

// Round 263 / 271: every sleepless mode, then every morning mode, ending on You Made It (never the sleep countdown's Milky Way)
const NIGHT = EFFECTS.filter((e) => e.id !== "milkyway" && !ACID_MODES.includes(e.id) && !MORNING_MODES.includes(e.id)).map((e) => e.id);
const MORNING = EFFECTS.filter((e) => MORNING_MODES.includes(e.id)).map((e) => e.id);
export const JOURNEY = [...NIGHT, ...MORNING];
const indexOf = (id) => EFFECTS.findIndex((e) => e.id === id);

const PACE_KEY = "eigengrau-rotate-mins";
export const PACES = [1, 2, 3, 5];
const readPace = () => { const v = Number(localStorage.getItem(PACE_KEY)); return PACES.includes(v) ? v : 2; };

// Round 298: cycle only visits the sides the sky is showing
// Round 300: Eigengrau is on both sides, so cycle always starts on it (once)
const openAt = (sides, n) => JOURNEY[n] === "eigengrau" || sides[MORNING_MODES.includes(JOURNEY[n]) ? "morning" : "night"];
const nextOpen = (sides, from) => { for (let n = from; n < JOURNEY.length; n++) if (openAt(sides, n)) return n; return -1; };

export const useJourney = ({ effectId, setIndex, goSide, sides, onEnd }) => {
  const [step, setStep] = useState(null);
  const [due, setDue] = useState(0);
  // Round 265: minutes per mode, remembered; a change mid-journey applies from the next mode
  const [mins, setMinsRaw] = useState(readPace);
  const setMins = (v) => { setMinsRaw(v); localStorage.setItem(PACE_KEY, String(v)); };
  const live = useRef({});
  live.current = { effectId, setIndex, goSide, onEnd, sides };
  const go = (n) => {
    const id = JOURNEY[n], { effectId: now, setIndex: set, goSide: cross } = live.current;
    // the night -> morning crossing uses the gentle morning fade; other steps the usual mode fade
    if (MORNING_MODES.includes(id) && !MORNING_MODES.includes(now)) cross(id); else set(indexOf(id));
    setStep(n);
  };
  useEffect(() => {
    if (step === null) return;
    // after You Made It has had its time, the whole site fades out
    const last = nextOpen(live.current.sides, step + 1) < 0;
    const ms = window.__journeyMs || mins * 60000;
    setDue(Date.now() + ms);
    const t = setTimeout(() => {
      const n = nextOpen(live.current.sides, step + 1);
      if (n < 0) { setStep(null); live.current.onEnd?.(); } else go(n);
    }, ms);
    return () => clearTimeout(t);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // picking a mode by hand (or anything else changing the mode) ends the journey
  useEffect(() => { if (step !== null && effectId !== JOURNEY[step]) setStep(null); }, [effectId, step]);
  useEffect(() => { window.__journey = step; }, [step]);
  const stop = () => setStep(null);
  return { on: step !== null, step, due, last: step !== null && nextOpen(sides, step + 1) < 0, stop, mins, setMins, toggle: () => (step === null ? go(Math.max(0, nextOpen(live.current.sides, 0))) : stop()) };
};

// Round 265: a small quiet line under rotate, like "rise over 10 min" under awake
export const RotatePace = ({ journey }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape" && !window.__override) { e.stopImmediatePropagation(); setOpen(false); } };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc, true);
    return () => { document.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc, true); };
  }, [open]);
  return (
    <span ref={ref} className="rotate-pace-wrap">
      <button type="button" className="awake-timer rotate-pace" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        title="how long cycle through zones stays on each mode" aria-label={`cycle through zones: ${journey.mins} minutes per mode. Tap to change.`} data-testid="rotate-pace">
        <b data-testid="rotate-pace-value">{journey.mins}</b> min each
      </button>
      {open && (
        <span className="rotate-pace-menu" role="group" aria-label="Minutes per mode" data-testid="rotate-pace-menu">
          {PACES.map((m) => (
            <button key={m} type="button" aria-pressed={journey.mins === m} onClick={() => { journey.setMins(m); setOpen(false); }} data-testid={`rotate-pace-${m}`}>{m} min</button>
          ))}
        </span>
      )}
    </span>
  );
};

// Round 271: the end of rotate modes: visuals and sound fade out together; a tap or key brings the site back
export const JourneyEnd = ({ on, onDone }) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const secs = window.__journeyFadeSecs || 12;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setValueAtTime(out.gain.value, ctx.currentTime);
    out.gain.linearRampToValueAtTime(0, ctx.currentTime + secs);
    let armed = false;
    const arm = setTimeout(() => { armed = true; }, 1500);
    const back = () => {
      if (!armed) return;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(1, t + 2);
      onDone();
    };
    ["pointerdown", "keydown"].forEach((e) => window.addEventListener(e, back));
    return () => { clearTimeout(arm); ["pointerdown", "keydown"].forEach((e) => window.removeEventListener(e, back)); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  // Round 276: one faint closing line as everything fades
  return (
    <div className="journey-end" data-on={on} data-testid="journey-end" aria-hidden={!on} style={{ transitionDuration: on ? `${window.__journeyFadeSecs || 12}s` : "2s" }}>
      <p className="journey-goodnight" data-testid="journey-goodnight" role={on ? "status" : undefined}>goodnight</p>
    </div>
  );
};

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Round 297: a small, quiet timer while cycle runs: time left until the next mode (or, on You Made It, until the fade)
export const CycleTimer = ({ journey, hidden }) => {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!journey.on) return;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [journey.on]);
  if (!journey.on || !journey.due) return null;
  const left = Math.max(0, Math.ceil((journey.due - Date.now()) / 1000));
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const last = journey.last;
  return (
    <span className="cycle-timer" data-hidden={hidden} data-testid="cycle-timer" role="timer"
      aria-label={`${last ? "cycle through zones fades out" : "next mode"} in ${plural(Math.floor(left / 60), "minute")} ${plural(left % 60, "second")}`}
      title={last ? "time left before cycle through zones fades out" : "time left until the next mode"}>{text}</span>
  );
};
