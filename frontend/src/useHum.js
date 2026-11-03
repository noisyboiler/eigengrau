import { useEffect } from "react";
import { getAudio } from "@/audio";

export const useHum = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const master = ctx.createGain();
    master.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.connect(master).connect(out);
    const nodes = [[110, "sine", 0.5], [55.4, "sine", 0.6], [82.6, "triangle", 0.15]].map(([f, type, g]) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      og.gain.value = g;
      o.connect(og).connect(filter);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain).connect(master.gain);
    lfo.start();
    nodes.push(lfo);
    master.gain.setTargetAtTime(0.06, ctx.currentTime, 1.2);
    return () => {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => {
        nodes.forEach((n) => n.stop());
        master.disconnect();
      }, 1500);
    };
  }, [on]);
};
