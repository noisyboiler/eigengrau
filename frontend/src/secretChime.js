import { useEffect, useRef } from "react";
import { getAudio, maybeEcho } from "@/audio";

// Round 301: one soft, distant, synthesised bell as the secret modes appear on the hour
const chime = () => {
  const { ctx, out } = getAudio();
  const t = ctx.currentTime + 0.05;
  const far = ctx.createBiquadFilter();
  far.type = "lowpass";
  far.frequency.value = 1800;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  far.connect(g).connect(maybeEcho(ctx, out, 1));
  [[523.25, 1, 5], [1444, 0.35, 2.6], [2826, 0.12, 1.4]].forEach(([f, a, d]) => {
    const o = ctx.createOscillator(), e = ctx.createGain();
    o.frequency.value = f;
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(a, t + 0.02);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e).connect(far);
    o.start(t);
    o.stop(t + d + 0.1);
  });
  setTimeout(() => { far.disconnect(); g.disconnect(); }, 6500);
  window.__chimes = (window.__chimes || 0) + 1;
};

export const useSecretChime = (on, quiet) => {
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current && !quiet && !window.__muted && !window.__alarmWaiting && document.visibilityState === "visible") chime();
    was.current = on;
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
};
