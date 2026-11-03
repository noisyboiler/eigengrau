import { useEffect, useState } from "react";

export const SLEEP_OPTIONS = [0, 1, 5, 15, 30, 60];

export const useSleepTimer = (minutes, run) => {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    setRemaining(minutes * 60);
    if (!minutes) return;
    const end = Date.now() + minutes * 60000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setRemaining(left);
      if (!left) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [minutes, run]);

  return { remaining, asleep: minutes > 0 && remaining === 0 };
};

export const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
