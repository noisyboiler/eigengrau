import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

// Round 255: a faint "tap anywhere for sound" note, only while the browser is holding the sound back
export const SoundHint = ({ muted }) => {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const { ctx } = getAudio();
    const check = () => setBlocked(ctx.state !== "running");
    const t = setTimeout(check, 1200);
    ctx.addEventListener("statechange", check);
    return () => { clearTimeout(t); ctx.removeEventListener("statechange", check); };
  }, []);
  return <div className="sound-hint" data-show={blocked && !muted} data-testid="sound-hint" aria-hidden={!(blocked && !muted)}>tap anywhere for sound</div>;
};
