import { SpotifyPlayer } from "@/SpotifyPlayer";

const noop = () => {};

export const AudioCluster = ({ controllerRef, initialUri, onWake }) => (
  <div className="audio-cluster" data-testid="audio-cluster" onPointerEnter={onWake}>
    <SpotifyPlayer controllerRef={controllerRef} initialUri={initialUri} onPlayback={noop} onReady={noop} />
    <a className="spotify-login" href="https://accounts.spotify.com/login" target="_blank" rel="noopener noreferrer" data-testid="spotify-login-link">
      Spotify login
    </a>
  </div>
);
