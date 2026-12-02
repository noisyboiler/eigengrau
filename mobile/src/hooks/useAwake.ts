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
  return { on, mins, setMins, left, toggle, stop, alarm, setAlarm };
};
