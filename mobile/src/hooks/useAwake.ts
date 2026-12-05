import { useCallback, useEffect, useRef, useState } from "react";
import { engine } from "@/src/audio/engine";
import { useStored } from "./useStored";

const FLOOR = 0.03;
const minsOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

// Awake.js: "wake" makes the music rise slowly from quiet; Round 220 alarm starts it at a clock time
export const useAwake = (blocked: boolean, onAlarm: () => void) => {
  const [on, setOn] = useState(false);
  const [alarm, setAlarm] = useStored<string>("sleep-site-awake-alarm", "");
  const [mins, setMins] = useStored<number>("sleep-site-awake-mins", 10, (v) => v >= 1 && v <= 60);
  const [left, setLeft] = useState(0);
  // Round 278/280: an alarm set in this visit fades the picture and music to nothing until it rises
  const [armed, setArmed] = useState(false);
  const setAlarmArmed = useCallback((v: string) => { setAlarm(v); setArmed(!!v); }, [setAlarm]);
  const alarmCb = useRef(onAlarm);
  alarmCb.current = onAlarm;
  const minsRef = useRef(mins);
  minsRef.current = mins;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  useEffect(() => {
    if (!on) return;
    const total = minsRef.current * 60000;
    const end = Date.now() + total;
    engine.rampOut(1, total / 1000, FLOOR);
    const tick = () => {
      const l = Math.max(0, end - Date.now());
      setLeft(l);
      if (!l) setOn(false);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => {
      clearInterval(id);
      if (!blockedRef.current) engine.rampOut(1, 2);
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
      const passed = last <= now ? last < target && target <= now : target > last || target <= now;
      if (passed) { alarmCb.current?.(); setOn(true); }
      last = now;
    };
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
    if (waiting) engine.rampOut(0, 8);
    else if (wasWaiting.current && !on) engine.rampOut(1, 3);
    wasWaiting.current = waiting;
  }, [waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  return { on, mins, setMins, left, toggle, stop, alarm, setAlarm: setAlarmArmed, waiting };
};
