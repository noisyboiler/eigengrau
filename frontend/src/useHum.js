import { useEffect, useRef } from "react";

export const useHum = (on, squeezing, asleep) => {
  const ref = useRef(null);

  useEffect(() => {
    if (!on) return;
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const master = ac.createGain();
    master.gain.value = 0;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.connect(master).connect(ac.destination);
    const oscs = [[110, "sine", 0.5], [55.4, "sine", 0.6], [82.6, "triangle", 0.15]].map(([f, type, g]) => {
      const o = ac.createOscillator();
      const og = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      og.gain.value = g;
      o.connect(og).connect(filter);
      o.start();
      return { o, base: f };
    });
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain).connect(master.gain);
    lfo.start();
    master.gain.setTargetAtTime(0.06, ac.currentTime, 1.2);
    const keepAlive = () => ac.state !== "running" && ac.state !== "closed" && ac.resume().catch(() => {});
    ac.addEventListener("statechange", keepAlive);
    document.addEventListener("visibilitychange", keepAlive);
    ref.current = { ac, master, filter, oscs };
    return () => {
      ac.removeEventListener("statechange", keepAlive);
      document.removeEventListener("visibilitychange", keepAlive);
      master.gain.setTargetAtTime(0, ac.currentTime, 0.3);
      setTimeout(() => ac.close(), 1500);
      ref.current = null;
    };
  }, [on]);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const now = a.ac.currentTime;
    const f = squeezing ? 0.62 : 1;
    a.oscs.forEach(({ o, base }) => o.frequency.setTargetAtTime(base * f, now, 0.8));
    a.filter.frequency.setTargetAtTime(squeezing ? 180 : 420, now, 0.8);
    a.master.gain.setTargetAtTime(asleep ? 0 : squeezing ? 0.09 : 0.06, now, asleep ? 4 : 0.8);
  }, [on, squeezing, asleep]);
};
