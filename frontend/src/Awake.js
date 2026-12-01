import { useCallback, useEffect, useRef, useState } from "react";
import { getAudio } from "@/audio";
import { fmtLeft } from "@/SleepFade";
import { Slider } from "@/components/ui/slider";

const KEY = "sleep-site-awake-mins";
const loadMins = () => { const v = Number(localStorage.getItem(KEY)); return v >= 1 && v <= 60 ? v : 10; };
const FLOOR = 0.03;

const rampOut = (to, secs, from) => {
  const { ctx, out } = getAudio();
  const t = ctx.currentTime;
  out.gain.cancelScheduledValues(t);
  out.gain.setValueAtTime(from ?? out.gain.value, t);
  out.gain.linearRampToValueAtTime(to, t + secs);
};

// Round 207: "awake" mirrors "sleep": music rises slowly from quiet to its normal level over a set time
export const useAwake = (blocked) => {
  const [on, setOn] = useState(false);
  const [mins, setMinsRaw] = useState(loadMins);
  const [left, setLeft] = useState(0);
  const minsRef = useRef(mins);
  minsRef.current = mins;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const setMins = (v) => { setMinsRaw(v); localStorage.setItem(KEY, String(v)); };
  useEffect(() => {
    if (!on) return;
    // a new length applies to the next rise, so moving the slider never drops the music mid-rise
    const total = minsRef.current * 60000 * (window.__awakeScale || 1);
    const end = Date.now() + total;
    rampOut(1, total / 1000, FLOOR);
    window.__awakeEndsAt = end;
    const tick = () => {
      const l = Math.max(0, end - Date.now());
      setLeft(l);
      if (!l) setOn(false);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => {
      clearInterval(id);
      window.__awakeEndsAt = null;
      // the SLEEP fade takes over the volume when it starts; otherwise settle back to normal
      if (!blockedRef.current) rampOut(1, 2);
    };
  }, [on]);
  useEffect(() => { if (blocked) setOn(false); }, [blocked]);
  const toggle = useCallback(() => setOn((o) => !o), []);
  return { on, mins, setMins, left, toggle };
};

export const AwakeCorner = ({ awake, disabled }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div ref={ref} className="awake-corner" data-on={awake.on} data-testid="awake-corner">
      <button type="button" className="ml-item now-sleep-link awake-link" onClick={awake.toggle} disabled={disabled} aria-pressed={awake.on} data-active={awake.on}
        title="awake: the music slowly rises from quiet to its normal level" data-testid="awake-button">
        <span className="ml-dot" /><span className="ns-sleep awake-word">awake</span>
      </button>
      <button type="button" className="awake-timer" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="awake-timer">
        {awake.on ? <>rising · <b data-testid="awake-countdown">{fmtLeft(awake.left)}</b></> : <>rise over <b data-testid="awake-mins-value">{awake.mins}</b> min</>}
      </button>
      {open && (
        <div className="awake-panel" data-testid="awake-panel">
          <span className="awake-sub">music rises over <b>{awake.mins}</b> min</span>
          <Slider className="awake-slider" min={1} max={60} step={1} value={[awake.mins]} onValueChange={([v]) => awake.setMins(v)}
            aria-label="How slowly the music rises" data-testid="awake-slider" />
          <div className="awake-scale"><span>1m</span><span>60m</span></div>
        </div>
      )}
    </div>
  );
};
