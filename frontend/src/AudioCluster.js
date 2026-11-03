import { Headphones, VolumeX } from "lucide-react";
import { SpotifyPlayer } from "@/SpotifyPlayer";

export const AudioCluster = ({ controllerRef, initialUri, onPlayback, onReady, ready, audioOn, onAudio, playing, onWake }) => (
  <div className="audio-cluster" data-testid="audio-cluster" onPointerEnter={onWake}>
    <SpotifyPlayer controllerRef={controllerRef} initialUri={initialUri} onPlayback={onPlayback} onReady={onReady} />
    <div className="audio-side">
      <button className="btn-audio" onClick={onAudio} disabled={!ready} data-active={audioOn} data-testid="audio-toggle" aria-label="Audio on or off">
        {audioOn ? <Headphones size={15} /> : <VolumeX size={15} />}
        <span>{audioOn ? "On" : "Off"}</span>
      </button>
      <a className="spotify-login" href="https://accounts.spotify.com/login" target="_blank" rel="noopener noreferrer" data-testid="spotify-login-link">
        Spotify login
      </a>
      <span className="now-state" data-testid="spotify-playing-state">{playing ? "Playing" : "Paused"}</span>
    </div>
  </div>
);
