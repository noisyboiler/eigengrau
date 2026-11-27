import { useCallback, useEffect, useRef, useState } from "react";
import { Square, Play } from "lucide-react";
import { audioStop, getAudio } from "@/audio";

export const useSafetyStop = (onFirstStart) => {
  const [stopped, setStopped] = useState(true);
  const [checked, setChecked] = useState(false);
  const started = useRef(false);
  const first = useRef(onFirstStart);
  first.current = onFirstStart;
  const begin = () => {
    audioStop.on = false;
    const { ctx } = getAudio();
    ctx.resume().catch(() => {});
    if (!started.current) { started.current = true; first.current?.(); }
    if (ctx.state === "running") return;
    const unlock = (e) => {
      if (e.key === "Escape" || audioStop.on || e.target?.closest?.('[data-testid="safety-stop-button"]')) return;
      ctx.resume().catch(() => {});
      ["pointerdown", "touchstart", "keydown"].forEach((n) => window.removeEventListener(n, unlock, true));
    };
    if (window.__unlockAudio) ["pointerdown", "touchstart", "keydown"].forEach((n) => window.removeEventListener(n, window.__unlockAudio, true));
    window.__unlockAudio = unlock;
    ["pointerdown", "touchstart", "keydown"].forEach((n) => window.addEventListener(n, unlock, true));
  };
  const stoppedRef = useRef(true);
  stoppedRef.current = stopped;
  const toggle = useCallback(() => {
    if (stoppedRef.current) begin();
    setStopped(!stoppedRef.current);
    setChecked(true);
  }, []);
  useEffect(() => {
    const { ctx } = getAudio();
    ctx.resume().catch(() => {});
    const t = setTimeout(() => {
      if (ctx.state === "running" && stoppedRef.current) { begin(); setStopped(false); }
      window.__autoStarted = ctx.state === "running";
      setChecked(true);
    }, 500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    audioStop.on = stopped;
    window.__safetyStopped = stopped;
    if (!checked) return;
    const { ctx } = getAudio();
    if (stopped) {
      ctx.suspend().catch(() => {});
      const id = setInterval(() => { if (ctx.state === "running") ctx.suspend().catch(() => {}); }, 500);
      return () => clearInterval(id);
    }
    ctx.resume().catch(() => {});
  }, [stopped, checked]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !e.repeat) toggle(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [toggle]);
  return { stopped, toggle, checked };
};

export const SafetyStop = ({ stopped, onToggle, checked }) => (
  <>
    {stopped && <div className="safety-screen" data-testid="safety-stop-screen" aria-hidden="true" />}
    {checked && (
      <button className="safety-stop" data-stopped={stopped} onClick={onToggle} data-testid="safety-stop-button"
        aria-label={stopped ? "Start sound and visuals" : "Wake up: stop all music and effects instantly, then start again in Eigengrau (Esc)"}
        data-tip={stopped ? undefined : "stop all music and effects instantly, then wake up in Eigengrau"}>
        {stopped ? <Play size={14} /> : <Square size={12.5} />}
        <span>{stopped ? "start" : "if you want to wake up, click here"}</span>
      </button>
    )}
  </>
);
