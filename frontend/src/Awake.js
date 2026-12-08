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
const ALARM_KEY = "sleep-site-awake-alarm";
const minsOfDay = (d) => d.getHours() * 60 + d.getMinutes();

export const useAwake = (blocked, onAlarm) => {
  const [on, setOn] = useState(false);
  // Round 220: a soft alarm: the rise starts by itself at a chosen clock time (the page must stay open)
  const [alarm, setAlarmRaw] = useState(() => localStorage.getItem(ALARM_KEY) || "");
  // Round 278: an alarm set in this visit fades the site to nothing until it rises
  const [armed, setArmed] = useState(false);
  const setAlarm = (v) => { setAlarmRaw(v); setArmed(!!v); v ? localStorage.setItem(ALARM_KEY, v) : localStorage.removeItem(ALARM_KEY); };
  const alarmCb = useRef(onAlarm);
  alarmCb.current = onAlarm;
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
  useEffect(() => {
    if (!alarm) return;
    const [hh, mm] = alarm.split(":").map(Number);
    const target = hh * 60 + mm;
    let last = minsOfDay(new Date());
    const check = () => {
      const now = minsOfDay(new Date());
      // fires once when the clock passes the set minute (also across midnight)
      const passed = last <= now ? last < target && target <= now : target > last || target <= now;
      if (passed || (window.__alarmNow && now === target)) { window.__alarmNow = false; window.__alarmFiredAt = Date.now(); alarmCb.current?.(); setOn(true); }
      last = now;
    };
    window.__alarmCheck = check;
    const id = setInterval(check, 5000);
    return () => clearInterval(id);
  }, [alarm]);
  const toggle = useCallback(() => setOn((o) => !o), []);
  const stop = useCallback(() => setOn(false), []);
  // when the alarm rises, the wait is over
  useEffect(() => { if (on) setArmed(false); }, [on]);
  const waiting = armed && !!alarm && !on;
  const wasWaiting = useRef(false);
  useEffect(() => {
    if (waiting) rampOut(0, 8);
    else if (wasWaiting.current && !on) rampOut(1, 3);
    wasWaiting.current = waiting;
    window.__alarmWaiting = waiting;
  }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  return { on, mins, setMins, left, toggle, stop, alarm, setAlarm, waiting };
};

export const AwakeCorner = ({ awake }) => {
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
      {/* Round 267: "set alarm" opens the wake time setting (the old tap-to-rise-now is gone) */}
      <button type="button" className="ml-item now-sleep-link awake-link" onClick={() => setOpen((o) => (o === "alarm" ? false : "alarm"))} aria-pressed={awake.on} data-active={awake.on} aria-expanded={open === "alarm"}
        title="set a gentle wakeup alarm: choose a time; the music starts very quietly, rises gently and the morning comes up"
        aria-label={awake.alarm ? `set a gentle wakeup alarm: set for ${awake.alarm}. Tap to change it.` : "set a gentle wakeup alarm: choose a time; the music starts very quietly, rises gently and the morning comes up"} data-testid="awake-button">
        <span className="ml-dot" /><span className="ns-sleep awake-word">set a gentle wakeup alarm</span>
      </button>
      <span className="awake-lines">
        <button type="button" className="awake-timer" onClick={() => { setOpen((o) => (o === "rise" ? false : "rise")); }} aria-expanded={open === "rise"} data-testid="awake-timer">
          {awake.on ? <>rising · <b data-testid="awake-countdown">{fmtLeft(awake.left)}</b></> : <>rise over <b data-testid="awake-mins-value">{awake.mins}</b> min</>}
        </button>
        {/* Round 267: the alarm has its own quiet line */}
        <button type="button" className="awake-timer awake-alarm-line" onClick={() => { setOpen((o) => (o === "alarm" ? false : "alarm")); }} aria-expanded={open === "alarm"}
          title="set a gentle wakeup alarm: the music starts very quietly at this time and rises gently" data-testid="awake-alarm-line">
          {awake.alarm ? <>alarm <b data-testid="awake-alarm-value">{awake.alarm}</b></> : "alarm off"}
        </button>
      </span>
      {open === "rise" && (
        <div className="awake-panel" data-testid="awake-panel">
          <span className="awake-sub">music rises over <b>{awake.mins}</b> min</span>
          <Slider className="awake-slider" min={1} max={60} step={1} value={[awake.mins]} onValueChange={([v]) => awake.setMins(v)}
            aria-label="How slowly the music rises" data-testid="awake-slider" />
          <div className="awake-scale"><span>1m</span><span>60m</span></div>
        </div>
      )}
      {open === "alarm" && (
        <div className="awake-panel" data-testid="awake-alarm-panel">
          <label className="awake-alarm">
            <span className="awake-sub">wake me at</span>
            <input type="time" value={awake.alarm} onChange={(e) => awake.setAlarm(e.target.value)} aria-label="Clock time the music starts rising" data-testid="awake-alarm-input" />
          </label>
          {awake.alarm && <button type="button" className="awake-clear" onClick={() => awake.setAlarm("")} data-testid="awake-alarm-clear">turn the alarm off</button>}
          {awake.on && <button type="button" className="awake-clear" onClick={awake.stop} data-testid="awake-stop-rise">stop the rise</button>}
          <span className="awake-note" data-testid="awake-alarm-note">the music starts very quietly, rises over {awake.mins} min and the morning comes up. please leave this page open, it can only wake you while it's open.</span>
        </div>
      )}
    </div>
  );
};

// Round 229: the alarm time can also be set on the night side, before sleeping
export const AlarmChip = ({ awake }) => (
  <label className="alarm-chip" data-on={!!awake.alarm} data-testid="night-alarm">
    <span className="alarm-chip-label">wake rising at</span>
    <input type="time" value={awake.alarm} onChange={(e) => awake.setAlarm(e.target.value)} aria-label="Clock time the music starts rising" data-testid="night-alarm-input" />
    {awake.alarm && <button type="button" className="awake-clear" onClick={(e) => { e.preventDefault(); awake.setAlarm(""); }} data-testid="night-alarm-clear">no alarm</button>}
  </label>
);
