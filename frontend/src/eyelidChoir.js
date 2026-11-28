import { useEffect } from "react";
import { getAudio } from "@/audio";

// slow minor progression for four distant voices (Hz)
const CHORDS = [
  [146.8, 174.6, 220.0, 293.7],
  [116.5, 146.8, 174.6, 233.1],
  [98.0, 146.8, 196.0, 233.1],
  [110.0, 164.8, 220.0, 277.2],
];
// "ah" vowel formants, so saw tones read as voices
const FORMANTS = [[700, 1], [1150, 0.5], [2600, 0.18]];
const CHANGE = 9000;

const room = (ctx) => {
  const len = Math.ceil(ctx.sampleRate * 4);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const v = ctx.createConvolver();
  v.buffer = ir;
  return v;
};

export const useEyelidChoir = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, post } = getAudio();
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(window.__choirPeak || 0.05, ctx.currentTime + 6);
    out.connect(post);
    const far = ctx.createBiquadFilter();
    far.type = "lowpass";
    far.frequency.value = 1800;
    const voices = ctx.createGain();
    voices.connect(far);
    far.connect(out);
    const verb = room(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 1.6;
    far.connect(verb).connect(wet).connect(out);
    const nodes = [];
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.6;
    vib.start();
    nodes.push(vib);
    const oscs = CHORDS[0].map((f, i) => {
      const g = ctx.createGain();
      g.gain.value = 0.25;
      // each voice breathes slowly on its own
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.07 + i * 0.023;
      const sd = ctx.createGain();
      sd.gain.value = 0.1;
      swell.connect(sd).connect(g.gain);
      swell.start();
      nodes.push(swell);
      FORMANTS.forEach(([ff, amp]) => {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = ff * (1 + i * 0.03);
        bp.Q.value = 6;
        const fg = ctx.createGain();
        fg.gain.value = amp;
        g.connect(bp).connect(fg).connect(voices);
      });
      return [-7, 7].map((cents) => {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.detune.value = cents;
        const vd = ctx.createGain();
        vd.gain.value = f * 0.004;
        vib.connect(vd).connect(o.frequency);
        o.connect(g);
        o.start();
        nodes.push(o);
        return o;
      });
    });
    let k = 0;
    const id = setInterval(() => {
      k = (k + 1) % CHORDS.length;
      window.__choirChord = k;
      // voices glide slowly to the next chord, like a held breath moving on
      oscs.forEach((pair, i) => pair.forEach((o) => o.frequency.setTargetAtTime(CHORDS[k][i], ctx.currentTime, 1.2)));
    }, CHANGE);
    window.__choirOn = true;
    window.__choirChord = 0;
    return () => {
      clearInterval(id);
      window.__choirOn = false;
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      setTimeout(() => { nodes.forEach((n) => n.stop()); out.disconnect(); }, 3000);
    };
  }, [on]);
};
