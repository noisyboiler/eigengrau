import { useEffect } from "react";
import { playAcidRiff } from "@/acid";
import { audioStop } from "@/audio";

export const useAcidSounds = (on) => {
  useEffect(() => {
    if (!on) return;
    let timer, riff;
    const loop = () => {
      if (audioStop.on) { timer = setTimeout(loop, 1000); return; }
      riff = playAcidRiff();
      timer = setTimeout(loop, riff.len * 1000 + 3000 + Math.random() * 9000);
    };
    timer = setTimeout(loop, 300);
    return () => { clearTimeout(timer); riff?.stop(); };
  }, [on]);
};
