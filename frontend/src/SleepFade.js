import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

export const SleepFade = ({ mins, spotifyRef }) => {
  const [dark, setDark] = useState(false);
  const secs = mins * 60 * (window.__sleepFadeScale || 1);

  useEffect(() => {
    const { ctx, out } = getAudio();
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(0, now + secs);
    const raf = requestAnimationFrame(() => setDark(true));
    window.__sleepFadeEndsAt = Date.now() + secs * 1000;
    const end = setTimeout(() => {
      try { if (spotifyRef.current?.__playing) spotifyRef.current.pause(); } catch { /* nothing loaded */ }
      window.__sleepFadeDone = true;
    }, secs * 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
      window.__sleepFadeDone = false;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(1, t + 2);
    };
  }, [secs, spotifyRef]);

  return (
    <div className="sleep-night" data-testid="sleep-fade-overlay" data-mins={mins}
      style={{ opacity: dark ? 1 : 0, transition: `opacity ${secs}s linear` }} />
  );
};

export const SleepPicker = ({ onPick, onCancel }) => (
  <div className="sleep-picker" data-testid="sleep-picker" role="group" aria-label="Fade to sleep over">
    <span className="sp-label">fade to sleep over</span>
    {[20, 60].map((m) => (
      <button key={m} className="sp-btn" onClick={() => onPick(m)} data-testid={`sleep-pick-${m}`}>{m} min</button>
    ))}
    <button className="sp-cancel" onClick={onCancel} data-testid="sleep-pick-cancel" aria-label="Cancel">×</button>
  </div>
);
