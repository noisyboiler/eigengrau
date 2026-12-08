import { useEffect, useRef, useState } from "react";
import { getAudio } from "@/audio";
import { startLullaby, stopLullaby } from "@/lullaby";
import { Slider } from "@/components/ui/slider";

export const fmtLeft = (ms) => {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

export const SleepFade = ({ mins, endsAt, onTick, onWake, onDone, dreamAfter }) => {
  const [op, setOp] = useState(0);
  const [night, setNight] = useState(0);
  const opRef = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const secs = mins * 60 * (window.__sleepFadeScale || 1);

  useEffect(() => {
    const { ctx, out } = getAudio();
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    const from = opRef.current, start = Date.now();
    const total = endsAt ? Math.max(0, endsAt - start) : secs * 1000 * (1 - from), end = start + total;
    out.gain.linearRampToValueAtTime(0, now + total / 1000);
    window.__sleepFadeEndsAt = end;
    window.__sleepFadeDone = false;
    let id;
    let lullabyStarted = false;
    const tick = () => {
      const f = total ? Math.min(1, (Date.now() - start) / total) : 1;
      opRef.current = from + (1 - from) * f;
      setOp(opRef.current);
      const left = Math.max(0, end - Date.now());
      onTick(left);
      const nightWindow = 30000 * (window.__sleepFadeScale || 1);
      setNight(left > 0 && left <= nightWindow ? Math.sin(Math.PI * (1 - left / nightWindow)) : 0);
      const lastMinute = 60000 * (window.__sleepFadeScale || 1);
      if (!lullabyStarted && left > 0 && left <= lastMinute && window.__lullabyMode !== "sleep") {
        lullabyStarted = true;
        startLullaby({ seconds: left / 1000, direct: true });
      }
      if (f < 1) return;
      clearInterval(id);
      window.__sleepFadeDone = true;
      doneRef.current?.();
    };
    tick();
    id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [secs, endsAt, onTick]);

  useEffect(() => () => {
    if (window.__lullabyMode === "sleep") stopLullaby();
    const { ctx, out } = getAudio();
    const t = ctx.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(1, t + 2);
    window.__sleepFadeDone = false;
  }, []);

  // Round 217: once asleep, the black slowly thins so Dreaming shows through, still silent
  const shown = dreamAfter ? 0.45 : op;
  return (
    <div className="sleep-night" data-testid="sleep-fade-overlay" data-mins={mins} data-dreaming={!!dreamAfter}
      style={{ opacity: shown, transition: dreamAfter ? "opacity 25s ease-in-out" : "opacity 0.5s linear", pointerEvents: op > 0.6 ? "auto" : "none" }} onPointerDown={() => op > 0.6 && onWake()}>
      <span className="goodnight" data-testid="goodnight-message" style={{ opacity: night }}>goodnight</span>
    </div>
  );
};

export const SleepPanel = ({ sleep, live, mins, setMins, leftMs, onToggle }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
  <aside ref={ref} className="sleep-panel" data-sleeping={sleep} data-open={open} data-testid="sleep-panel">
    <span className="spn-label">{sleep ? "asleep in" : live ? "sound off in" : "sleep countdown"}</span>
    <button className="spn-time" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="sleep-countdown">{fmtLeft(sleep || live ? leftMs : mins * 60000)}</button>
    <div className="spn-controls">
      <span className="spn-sub">fade over <b data-testid="sleep-length-value">{mins}</b> min</span>
      <Slider className="spn-slider" min={5} max={180} step={5} value={[mins]} onValueChange={([v]) => setMins(v)}
        aria-label="How slowly the site goes to sleep" data-testid="sleep-length-slider" />
      <div className="spn-scale"><span>5m</span><span>3h</span></div>
      <button className="spn-btn" onClick={onToggle} data-testid="sleep-panel-toggle">{sleep ? "wake up" : "start sleep"}</button>
    </div>
  </aside>
  );
};

// Round 267: a small quiet line under "sleep countdown" showing the countdown length; tap for a 5 min - 3 h slider
export const SleepLength = ({ mins, setMins }) => {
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
  const label = mins <= 60 ? `${mins} min` : mins % 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins / 60} h`;
  return (
    <span ref={ref} className="sleep-length-wrap">
      <button type="button" className="awake-timer sleep-length" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        title="how long the sleep countdown lasts" aria-label={`create a sleep countdown: ${label}. Tap to change.`} data-testid="sleep-length">
        <b data-testid="sleep-length-line-value">{label}</b>
      </button>
      {open && (
        <div className="awake-panel sleep-length-panel" data-testid="sleep-length-panel">
          <span className="awake-sub">countdown <b>{label}</b></span>
          <Slider className="awake-slider" min={5} max={180} step={5} value={[mins]} onValueChange={([v]) => setMins(v)}
            aria-label="Countdown length" data-testid="sleep-length-popover-slider" />
          <div className="awake-scale"><span>5m</span><span>3h</span></div>
          <span className="awake-note">tap countdown to start: the Milky Way, then the sound fades to silence</span>
        </div>
      )}
    </span>
  );
};
