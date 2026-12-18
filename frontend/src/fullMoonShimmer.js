import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);
// Round 353: a faint, silvery shimmer over the hum on full-moon nights: high soft sines on the hum's A,
// each slowly swelling and fading on its own, with a gentle tremolo; all generated, very quiet (peak about 0.008)
const PARTIALS = [1760, 2217.5, 2637, 3520, 4434];
export const SHIMMER_LEVEL = 0.008;

export const useFullMoonShimmer = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(SHIMMER_LEVEL, ctx.currentTime + 10);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1200;
    hp.connect(bus).connect(out);
    const trem = ctx.createOscillator(), tg = ctx.createGain();
    trem.frequency.value = 5.5; tg.gain.value = 0.25;
    const tremBus = ctx.createGain(); tremBus.gain.value = 0.75;
    trem.connect(tg).connect(tremBus.gain); trem.start();
    tremBus.connect(hp);
    const nodes = [trem], timers = [];
    PARTIALS.forEach((f) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
      o.type = "sine"; o.frequency.value = f; o.detune.value = rand(-6, 6);
      g.gain.value = 0; pan.pan.value = rand(-0.7, 0.7);
      o.connect(g).connect(pan).connect(tremBus); o.start(); nodes.push(o);
      const swell = () => {
        if (!audioStop.on) {
          const t = ctx.currentTime;
          g.gain.setTargetAtTime(rand(0.25, 1) / PARTIALS.length * 2, t, rand(1.5, 3));
          g.gain.setTargetAtTime(0, t + rand(3, 6), rand(2, 4));
        }
        timers.push(setTimeout(swell, rand(6000, 14000)));
      };
      timers.push(setTimeout(swell, rand(0, 5000)));
    });
    window.__shimmer = bus;
    return () => {
      timers.forEach(clearTimeout);
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 1);
      window.__shimmer = null;
      setTimeout(() => { nodes.forEach((n) => { try { n.stop(); } catch (e) { /* stopped */ } }); bus.disconnect(); }, 6000);
    };
  }, [on]);
};
