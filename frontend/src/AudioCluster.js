import { useCallback, useEffect, useRef, useState } from "react";
import { SpotifyPlayer } from "@/SpotifyPlayer";
import { audioStop, musicHold } from "@/audio";
import { RefreshCw } from "lucide-react";

const useTrackTitle = (uri) => {
  const [title, setTitle] = useState("");
  useEffect(() => {
    const m = uri?.match(/^spotify:(track|episode):(\w+)$/);
    if (!m) return;
    let alive = true;
    fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/${m[1]}/${m[2]}`)
      .then((r) => r.json())
      .then((j) => { if (alive) { setTitle(j.title || ""); window.__nowPlaying = j.title; } })
      .catch(() => {});
    return () => { alive = false; };
  }, [uri]);
  return title;
};

const useMusicOnEntry = (controllerRef, ready) => {
  const done = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const play = () => {
      const c = controllerRef.current;
      if (done.current || !c || audioStop.on || musicHold.on) return;
      if (c.__playing) { done.current = true; return; }
      try { c.play(); window.__musicAutoTried = (window.__musicAutoTried || 0) + 1; } catch { /* blocked */ }
    };
    const check = setTimeout(() => { if (controllerRef.current?.__playing) done.current = true; }, 2500);
    const onGesture = (e) => {
      if (e.key === "Escape" || audioStop.on) return;
      if (e.target.closest?.('[data-testid="spotify-embed"], [data-testid="safety-stop-button"]')) { done.current = true; return; }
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

export const AudioCluster = ({ controllerRef, initialUri, onWake, onReady, onRefresh, refreshOff, onTrackEnd }) => {
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [uri, setUri] = useState(null);
  const title = useTrackTitle(uri);
  const lastPos = useRef(0);
  const onPlayback = useCallback((d) => {
    const p = !d.isPaused;
    setPlaying(p);
    if (d.playingURI) setUri(d.playingURI);
    if (controllerRef.current) controllerRef.current.__playing = p;
    const ended = d.isPaused && d.duration > 0 && lastPos.current > d.duration - 4000 && (d.position === 0 || d.position >= d.duration - 1500);
    lastPos.current = d.position;
    if (ended) { lastPos.current = 0; onTrackEnd?.(d.playingURI); }
  }, [controllerRef, onTrackEnd]);
  useMusicOnEntry(controllerRef, ready);
  useEffect(() => { if (ready) onReady?.(); }, [ready, onReady]);

  return (
    <div className="audio-cluster" data-testid="audio-cluster" onPointerEnter={onWake}>
      <SpotifyPlayer controllerRef={controllerRef} initialUri={initialUri} onPlayback={onPlayback} onReady={setReady} />
      <div className="audio-row">
        <button className="refresh-music" onClick={onRefresh} disabled={!ready || refreshOff} data-testid="refresh-music-button" aria-label="Refresh music: play a different track">
          <RefreshCw size={11} /> refresh music
        </button>
        <a className="spotify-login" href="https://accounts.spotify.com/login" target="_blank" rel="noopener noreferrer" data-testid="spotify-login-link">
          Spotify login
        </a>
      </div>
      <div className="now-playing" data-playing={playing} data-testid="now-playing">
        <span className="np-label">{playing ? "now playing" : "paused"}</span>
        <span className="np-title" data-testid="now-playing-title">{title || "—"}</span>
      </div>
    </div>
  );
};
