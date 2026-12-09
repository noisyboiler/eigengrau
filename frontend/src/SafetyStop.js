import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { audioStop, getAudio } from "@/audio";

export const useSafetyStop = (onFirstStart, onWake) => {
  // Round 199: Eigengrau starts instantly; sound unlocks on the first tap, click or key
  const [stopped, setStopped] = useState(false);
  const [checked, setChecked] = useState(true);
  const started = useRef(false);
  const first = useRef(onFirstStart);
  first.current = onFirstStart;
  const wake = useRef(onWake);
  wake.current = onWake;
  const begin = () => {
    audioStop.on = false;
    const { ctx } = getAudio();
    ctx.resume().catch(() => {});
    if (!started.current) { started.current = true; first.current?.(); }
    if (ctx.state === "running") return;
    // Round 253: if the browser blocked sound on load, the first tap, click or key starts it (listeners stay until it is really running)
    const EVENTS = ["pointerdown", "touchstart", "touchend", "mousedown", "click", "keydown"];
    const unlock = () => {
      if (audioStop.on) return;
      ctx.resume().then(() => {
        if (ctx.state === "running") EVENTS.forEach((n) => window.removeEventListener(n, unlock, true));
      }).catch(() => {});
    };
    if (window.__unlockAudio) EVENTS.forEach((n) => window.removeEventListener(n, window.__unlockAudio, true));
    window.__unlockAudio = unlock;
    EVENTS.forEach((n) => window.addEventListener(n, unlock, true));
  };
  const stoppedRef = useRef(false);
  stoppedRef.current = stopped;
  const toggle = useCallback(() => {
    // Round 182: waking no longer freezes; it fades gently into "good morning"
    if (!stoppedRef.current) { wake.current?.(); return; }
    begin();
    setStopped(false);
    setChecked(true);
  }, []);
  useEffect(() => {
    begin();
    window.__autoStarted = true;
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
    // an open legal panel takes Esc for itself
    // Round 212: in full screen, Esc only leaves full screen (the browser may also exit it before we see the key)
    const onKey = (e) => {
      if (e.key !== "Escape" || e.repeat || window.__modals > 0 || window.__modalOpen) return;
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      if (fs) { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); return; }
      if (window.__moreOpen || window.__optsOpen) return;
      if (Date.now() - (window.__fsExitAt || 0) < 600) return;
      toggle();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [toggle]);
  return { stopped, toggle, checked };
};

export const SafetyStop = ({ stopped, onToggle }) => (
  <>
    {stopped && <div className="safety-screen" data-testid="safety-stop-screen" aria-hidden="true" />}
    <button className="safety-stop" data-stopped={stopped} onClick={onToggle} data-testid="safety-stop-button"
        aria-label={stopped ? "Start sound and visuals" : "Wake up: stop this mode and fade gently into good morning (Esc)"}
        >
        {stopped && <Play size={14} />}
        <span className={stopped ? undefined : "ml-label"}>{stopped ? "start" : "sunrise"}</span>
      </button>
  </>
);
