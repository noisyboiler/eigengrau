import { useCallback, useState } from "react";
import { Play, Square } from "lucide-react";
import { SpotifyPlayer } from "@/SpotifyPlayer";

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
