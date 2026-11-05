import { useCallback, useEffect, useRef, useState } from "react";
import { Square, Play } from "lucide-react";
import { audioStop, getAudio } from "@/audio";

export const useSafetyStop = (spotifyRef) => {
  const [stopped, setStopped] = useState(false);
  const wasPlaying = useRef(false);
  const toggle = useCallback(() => setStopped((s) => !s), []);
  useEffect(() => {
    audioStop.on = stopped;
    window.__safetyStopped = stopped;
    const { ctx } = getAudio();
    const pauseSpotify = () => { try { if (spotifyRef.current?.__playing) spotifyRef.current.pause(); } catch { /* not ready */ } };
    if (stopped) {
      wasPlaying.current = !!spotifyRef.current?.__playing;
      ctx.suspend().catch(() => {});
      pauseSpotify();
      const id = setInterval(() => { pauseSpotify(); if (ctx.state === "running") ctx.suspend().catch(() => {}); }, 500);
      return () => clearInterval(id);
    }
    ctx.resume().catch(() => {});
    if (wasPlaying.current) { try { spotifyRef.current?.resume(); } catch { /* not ready */ } }
    wasPlaying.current = false;
  }, [stopped, spotifyRef]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !e.repeat) toggle(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [toggle]);
  return { stopped, toggle };
};

export const SafetyStop = ({ stopped, onToggle }) => (
  <>
    {stopped && <div className="safety-screen" data-testid="safety-stop-screen" aria-hidden="true" />}
    <button className="safety-stop" data-stopped={stopped} onClick={onToggle} data-testid="safety-stop-button"
      aria-label={stopped ? "Resume music and effects" : "Safety stop: stop all music and effects now (Esc)"}>
      {stopped ? <Play size={11} /> : <Square size={10} />}
      <span>{stopped ? "resume" : "stop"}</span>
    </button>
  </>
);
