import { useEffect, useState } from "react";
import { EFFECTS } from "@/effects";

const KEY = "closed-eyes-settings";

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const useSettings = () => {
  const [saved] = useState(load);
  const [index, setIndex] = useState(() => Math.max(0, EFFECTS.findIndex((e) => e.id === saved.effectId)));
  const [speed, setSpeed] = useState(saved.speed ?? 1);
  const [timerPref, setTimerPref] = useState(saved.timerPref ?? 30);
  const [breathing, setBreathing] = useState(saved.breathing ?? false);
  const [fishMode, setFishMode] = useState(saved.fishMode ?? 1);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ effectId: EFFECTS[index].id, speed, timerPref, breathing, fishMode }));
  }, [index, speed, timerPref, breathing, fishMode]);

  return { index, setIndex, speed, setSpeed, timerPref, setTimerPref, breathing, setBreathing, fishMode, setFishMode };
};
