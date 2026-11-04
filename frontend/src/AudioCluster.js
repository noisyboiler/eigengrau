import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { SpotifyPlayer } from "@/SpotifyPlayer";

const useMusicOnEntry = (controllerRef, ready) => {
  const done = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const play = () => {
      const c = controllerRef.current;
      if (done.current || !c) return;
      if (c.__playing) { done.current = true; return; }
      try { c.play(); window.__musicAutoTried = (window.__musicAutoTried || 0) + 1; } catch { /* blocked */ }
    };
    const check = setTimeout(() => { if (controllerRef.current?.__playing) done.current = true; }, 2500);
    const onGesture = (e) => {
      if (e.target.closest?.('[data-testid="music-play-stop-button"], [data-testid="spotify-embed"]')) { done.current = true; return; }
      play();
      done.current = true;
      remove();
    };
    const remove = () => {
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
    };
    play();
    window.addEventListener("pointerdown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
    return () => { clearTimeout(check); remove(); };
  }, [ready, controllerRef]);
};

export const AudioCluster = ({ controllerRef, initialUri, onWake }) => {
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const onPlayback = useCallback((p) => {
    setPlaying(p);
    if (controllerRef.current) controllerRef.current.__playing = p;
  }, [controllerRef]);
  const toggle = () => {
    try { controllerRef.current?.togglePlay(); } catch { /* not ready */ }
  };
  useMusicOnEntry(controllerRef, ready);

  return (
    <div className="audio-cluster" data-testid="audio-cluster" onPointerEnter={onWake}>
      <SpotifyPlayer controllerRef={controllerRef} initialUri={initialUri} onPlayback={onPlayback} onReady={setReady} />
      <div className="audio-row">
        <button className="music-btn" onClick={toggle} disabled={!ready} data-playing={playing} aria-pressed={playing} data-testid="music-play-stop-button">
          <span className="music-icon">{playing ? <Square size={13} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</span>
          <span data-testid="music-play-stop-label">{!ready ? "loading music" : playing ? "stop music" : "play music"}</span>
        </button>
        <a className="spotify-login" href="https://accounts.spotify.com/login" target="_blank" rel="noopener noreferrer" data-testid="spotify-login-link">
          Spotify login
        </a>
      </div>
    </div>
  );
};
