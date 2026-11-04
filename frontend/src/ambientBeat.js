import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

const BPM = 112;
const FADE_IN = 40;
const LEVEL = 0.34;
const CHORDS = [
  [73.42, 146.83, 174.61, 220, 261.63],
  [58.27, 116.54, 146.83, 174.61, 220],
  [65.41, 130.81, 164.81, 196, 246.94],
  [55, 110, 130.81, 164.81, 196],
];
const LEAD = [293.66, 349.23, 392, 440, 523.25];
const CURVE = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i / 512) - 1) * 1.6));

const noise = (ctx, secs) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const burst = (ctx, dest, buf, t, { type, freq, q = 1, amp, dur }) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(amp, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 0.2);
  s.stop(t + dur + 0.02);
};

const kick = (ctx, dest, t) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(125, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(1, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + 0.6);
};

const snare = (ctx, dest, buf, t) => {
  burst(ctx, dest, buf, t, { type: "bandpass", freq: 1900, q: 0.8, amp: 0.45, dur: 0.2 });
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(200, t);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + 0.12);
};

const voice = (ctx, dest, wobble, f, t, dur, { type, peak, attack, release, detunes }) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t + dur);
  g.connect(dest);
  detunes.forEach((det) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = det;
    wobble.connect(o.detune);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
};

const start = () => {
  const { ctx, out } = getAudio();
  const now = ctx.currentTime;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(LEVEL, now + FADE_IN * (window.__ambientScale || 1));
  const tape = ctx.createWaveShaper();
  tape.curve = CURVE;
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 5200;
  tape.connect(warm).connect(bus).connect(out);
  const drums = ctx.createGain();
  drums.gain.value = 0.9;
  drums.connect(tape);
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 1100;
  padFilter.Q.value = 3;
  padFilter.connect(tape);
  const sweep = ctx.createOscillator();
  const sweepAmt = ctx.createGain();
  sweep.frequency.value = 0.045;
  sweepAmt.gain.value = 650;
  sweep.connect(sweepAmt).connect(padFilter.frequency);
  const wob = ctx.createOscillator();
  const wobAmt = ctx.createGain();
  wob.frequency.value = 0.35;
  wobAmt.gain.value = 9;
  wob.connect(wobAmt);
  const bassFilter = ctx.createBiquadFilter();
  bassFilter.type = "lowpass";
  bassFilter.frequency.value = 340;
  bassFilter.Q.value = 4;
  bassFilter.connect(tape);
  const leadFilter = ctx.createBiquadFilter();
  leadFilter.type = "lowpass";
  leadFilter.frequency.value = 1300;
  leadFilter.connect(tape);
  const hiss = ctx.createBufferSource();
  hiss.buffer = noise(ctx, 2);
  hiss.loop = true;
  const hissF = ctx.createBiquadFilter();
  hissF.type = "highpass";
  hissF.frequency.value = 4000;
  const hissG = ctx.createGain();
  hissG.gain.value = 0.012;
  hiss.connect(hissF).connect(hissG).connect(warm);
  [sweep, wob, hiss].forEach((n) => n.start(now));
  const buf = noise(ctx, 0.6);
  const step = 60 / BPM / 4;
  let n = 0;
  let next = now + 0.1;
  let leadNote = 2;
  const loop = () => {
    while (next < ctx.currentTime + 0.2) {
      const s = n % 16, bar = Math.floor(n / 16);
      const chord = CHORDS[Math.floor(bar / 2) % CHORDS.length];
      const swing = s % 2 === 1 ? step * 0.12 : 0;
      const t = next + swing;
      if (s === 0 || s === 8 || (s === 11 && bar % 2 === 1) || (s === 14 && Math.random() < 0.25)) kick(ctx, drums, t);
      if (s === 4 || s === 12) snare(ctx, drums, buf, t);
      if (s % 2 === 0) burst(ctx, drums, buf, t, { type: "highpass", freq: 8000, amp: s % 4 === 2 ? 0.16 : 0.08, dur: 0.04 });
      else if (Math.random() < 0.6) burst(ctx, drums, buf, t, { type: "bandpass", freq: 6500, q: 1.5, amp: 0.05, dur: 0.05 });
      if (s === 0 && bar % 2 === 0) chord.slice(1).forEach((f) => voice(ctx, padFilter, wobAmt, f, t, step * 32, { type: "sawtooth", peak: 0.045, attack: step * 10, release: step * 10, detunes: [-11, 0, 9] }));
      if ([0, 3, 6, 10, 14].includes(s)) voice(ctx, bassFilter, wobAmt, chord[0], t, step * (s === 14 ? 2 : 3), { type: "sawtooth", peak: 0.28, attack: 0.01, release: 0.06, detunes: [0] });
      if (bar % 4 >= 2 && s % 4 === 0 && Math.random() < 0.55) {
        leadNote = Math.max(0, Math.min(LEAD.length - 1, leadNote + Math.floor(Math.random() * 3) - 1));
        voice(ctx, leadFilter, wobAmt, LEAD[leadNote], t, step * 4, { type: "square", peak: 0.04, attack: 0.06, release: step * 1.5, detunes: [0, 6] });
      }
      next += step;
      n++;
    }
  };
  const id = setInterval(loop, 50);
  loop();
  window.__ambientOn = true;
  window.__ambientLevel = LEVEL;
  return () => {
    clearInterval(id);
    window.__ambientOn = false;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => { [sweep, wob, hiss].forEach((x) => { try { x.stop(); } catch { /* stopped */ } }); bus.disconnect(); }, 2000);
  };
};

export const useAmbientBeat = (enabled, delayMs = 60000) => {
  const [due, setDue] = useState(false);
  useEffect(() => {
    const ms = window.__ambientDelay ?? delayMs;
    window.__ambientStartsAt = Date.now() + ms;
    const t = setTimeout(() => setDue(true), ms);
    return () => clearTimeout(t);
  }, [delayMs]);
  useEffect(() => {
    if (!due || !enabled) return;
    let stop;
    const { ctx } = getAudio();
    const begin = () => {
      if (ctx.state !== "running") {
        ctx.addEventListener("statechange", begin, { once: true });
        return;
      }
      stop = start();
    };
    begin();
    return () => {
      ctx.removeEventListener("statechange", begin);
      stop?.();
    };
  }, [due, enabled]);
};
