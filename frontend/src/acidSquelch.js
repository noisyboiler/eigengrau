import { useEffect } from "react";
import { audioStop, getAudio } from "@/audio";

// Round 324: an original, squelchy acid line that plays along with the acid rave (~8 s).
// A sawtooth through a very resonant low-pass whose cutoff snaps open on each sixteenth and closes fast,
// with accents and slides on a fresh random 16-step pattern in A minor each rave. Nothing sampled.
const BPM = 128;
const LEVEL = 0.07;
const NOTES = [55, 65.41, 73.42, 82.41, 98, 110, 130.81];
const rand = (a, b) => a + Math.random() * (b - a);

const pattern = () => Array.from({ length: 16 }, () => ({
  rest: Math.random() < 0.18,
  f: NOTES[Math.floor(rand(0, NOTES.length))] * (Math.random() < 0.2 ? 2 : 1),
  accent: Math.random() < 0.3,
  slide: Math.random() < 0.25,
}));

export const useAcidSquelch = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const now = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = "sawtooth";
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 16; lp.frequency.value = 300;
    const amp = ctx.createGain(); amp.gain.value = 0;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(LEVEL, now + 0.4);
    o.connect(lp).connect(amp).connect(bus).connect(out);
    o.start(now);
    const pat = pattern(), step = 60 / BPM / 4;
    let next = now + 0.05, i = 0;
    const tick = () => {
      while (next < ctx.currentTime + 0.2) {
        const n = pat[i % 16];
        if (!n.rest && !audioStop.on) {
          if (n.slide) o.frequency.linearRampToValueAtTime(n.f, next + step * 0.6);
          else o.frequency.setValueAtTime(n.f, next);
          const peak = n.accent ? 2800 : 1500;
          lp.frequency.setValueAtTime(peak, next);
          lp.frequency.exponentialRampToValueAtTime(260, next + step * (n.accent ? 0.9 : 0.6));
          amp.gain.setValueAtTime(n.accent ? 1 : 0.7, next);
          amp.gain.setTargetAtTime(n.slide ? 0.6 : 0.05, next + step * 0.5, 0.03);
        } else amp.gain.setTargetAtTime(0, next, 0.02);
        next += step; i++;
      }
    };
    tick();
    const id = setInterval(tick, 50);
    window.__squelchOn = true;
    return () => {
      clearInterval(id);
      window.__squelchOn = false;
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, 0.1);
      o.stop(t + 0.8);
      setTimeout(() => bus.disconnect(), 1000);
    };
  }, [on]);
};
