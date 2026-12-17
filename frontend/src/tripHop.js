import { useEffect, useState } from "react";
import { audioStop, getAudio } from "@/audio";

// Round 224: an original, site-made slow trip-hop beat (B key): heavy kick, dusty snare, deep sub, dark pad, vinyl crackle
// Round 320: about 10% slower (was 78 BPM) and the low end about 40% quieter (kick 0.9 -> 0.54, bass 0.45 -> 0.27)
const BPM = 70;
const LOW = 0.6;
const RISE = 75;
const MAX = 0.55;
const rand = (a, b) => a + Math.random() * (b - a);

let st = null;

const noiseBuf = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const kick = (ctx, bus, t) => {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9 * LOW, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(g).connect(bus);
  o.start(t); o.stop(t + 0.75);
};

const snare = (ctx, bus, verb, t) => {
  const s = ctx.createBufferSource(); s.buffer = st.noise;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1700; f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  s.connect(f).connect(g); g.connect(bus); g.connect(verb);
  s.start(t, rand(0, 1)); s.stop(t + 0.35);
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.frequency.value = 185;
  og.gain.setValueAtTime(0.25, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(og).connect(bus); o.start(t); o.stop(t + 0.15);
};

const hat = (ctx, bus, t, v) => {
  const s = ctx.createBufferSource(); s.buffer = st.noise;
  const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 9500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  s.connect(f).connect(lp).connect(g).connect(bus);
  s.start(t, rand(0, 1)); s.stop(t + 0.08);
};

// A minor, low and slow: A, F, C, G roots, one bar each
const ROOTS = [55, 43.65, 65.41, 49];
const bass = (ctx, bus, t, f, len) => {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = "sine"; o2.type = "triangle";
  o.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 4;
  lp.type = "lowpass"; lp.frequency.value = 260;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.45 * LOW, t + 0.06);
  g.gain.setTargetAtTime(0.0001, t + len * 0.8, 0.12);
  o.connect(g); o2.connect(lp).connect(g); g.connect(bus);
  o.start(t); o2.start(t); o.stop(t + len + 0.5); o2.stop(t + len + 0.5);
};

const pad = (ctx, bus, t, f, len) => {
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = 2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05, t + len * 0.4);
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
  lp.connect(g).connect(bus);
  [1, 1.5, 2.4, 3].forEach((m, i) => {
    const o = ctx.createOscillator(); o.type = "sawtooth";
    o.frequency.value = f * 4 * m * (i === 2 ? 1 / 1.2 : 1); o.detune.value = rand(-9, 9);
    o.connect(lp); o.start(t); o.stop(t + len + 0.8);
  });
};

// Round 322: an original AFX / braindance-style rumble under the beat: a low, slightly wobbly, glitchy drone.
// Kept quiet (gain 0.06, about 11 dB under the 0.27 bassline): detuned saw + square an octave below the root, a wobbling low-pass,
// a slow pitch drift, and random 1/32 stutters (gating) on some sixteenths. All generated here; nothing sampled.
const RUMBLE = 0.06;
const rumble = (ctx, bus, t, f, len, step) => {
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), gate = ctx.createGain();
  o.type = "sawtooth"; o2.type = "square";
  o.frequency.value = f / 2; o2.frequency.value = f / 2; o2.detune.value = rand(-14, -8);
  lp.type = "lowpass"; lp.frequency.value = 120; lp.Q.value = 1.5;
  const wob = ctx.createOscillator(), wobAmt = ctx.createGain();
  wob.frequency.value = rand(0.9, 1.8); wobAmt.gain.value = 55;
  wob.connect(wobAmt).connect(lp.frequency);
  const drift = ctx.createOscillator(), driftAmt = ctx.createGain();
  drift.frequency.value = 0.23; driftAmt.gain.value = 12;
  drift.connect(driftAmt); driftAmt.connect(o.detune); driftAmt.connect(o2.detune);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(RUMBLE, t + 0.4);
  g.gain.setValueAtTime(RUMBLE, t + len - 0.5);
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.2);
  gate.gain.setValueAtTime(1, t);
  for (let i = 1; i < 16; i++) {
    if (Math.random() < 0.28) {
      const at = t + i * step;
      gate.gain.setValueAtTime(rand(0.15, 0.4), at);
      gate.gain.setValueAtTime(1, at + step / 2);
    }
  }
  o.connect(lp); o2.connect(lp); lp.connect(g).connect(gate).connect(bus);
  [o, o2, wob, drift].forEach((n) => { n.start(t); n.stop(t + len + 0.3); });
};

// Round 338: a low swarming beat: four quiet sine/triangle voices around the root, each slightly detuned and drifting,
// each pulsing softly on its own shifting sixteenth pattern and slowly panning, so together they swarm under the beat.
// Kept quiet (total peak about 0.05, under the 0.06 rumble and the 0.27 bassline); low-passed at 150 Hz. All generated here.
const SWARM = 0.05;
const swarm = (ctx, bus, t, f, len, step) => {
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 150; lp.Q.value = 0.9;
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.0001, t);
  sg.gain.linearRampToValueAtTime(1, t + 0.3);
  sg.gain.setValueAtTime(1, t + len - 0.3);
  sg.gain.linearRampToValueAtTime(0.0001, t + len + 0.2);
  lp.connect(sg).connect(bus);
  const voices = [[1, "sine"], [1, "triangle"], [2, "sine"], [1.5, "sine"]];
  voices.forEach(([m, type], vi) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    o.type = type;
    o.frequency.value = f * m;
    o.detune.setValueAtTime(rand(-18, 18), t);
    o.detune.linearRampToValueAtTime(rand(-18, 18), t + len);
    pan.pan.setValueAtTime(rand(-0.6, 0.6), t);
    pan.pan.linearRampToValueAtTime(rand(-0.6, 0.6), t + len);
    const peak = (SWARM / voices.length) * 1.6 * (vi === 3 ? 0.5 : 1);
    g.gain.setValueAtTime(0.0001, t);
    // off-beat sixteenths mostly, so it moves around the kick rather than doubling it
    for (let i = 0; i < 16; i++) {
      if (i === 0 || i === 7 || i === 10) continue;
      if (Math.random() < 0.3) {
        const at = t + i * step + rand(0, step * 0.15);
        g.gain.setTargetAtTime(peak * rand(0.5, 1), at, 0.02);
        g.gain.setTargetAtTime(0.0001, at + step * rand(0.6, 1.6), 0.07);
      }
    }
    o.connect(g).connect(pan).connect(lp);
    o.start(t); o.stop(t + len + 0.4);
  });
};

const schedule = () => {
  const { ctx } = getAudio();
  const beat = 60 / BPM, step = beat / 4;
  while (st.next < ctx.currentTime + 0.25) {
    const t = st.next, i = st.step % 16, bar = Math.floor(st.step / 16);
    const swing = i % 2 ? step * 0.12 : 0;
    if (!audioStop.on) {
      if (i === 0 || i === 7 || i === 10) kick(ctx, st.drums, t);
      if (i === 4 || i === 12) snare(ctx, st.drums, st.verb, t + step * 0.05);
      if (i % 2 === 0 || Math.random() < 0.25) hat(ctx, st.drums, t + swing, i % 4 === 2 ? 0.12 : 0.06);
      if (i === 0) { bass(ctx, st.music, t, ROOTS[bar % 4], beat * 2.5); pad(ctx, st.music, t, ROOTS[bar % 4], beat * 4); rumble(ctx, st.music, t, ROOTS[bar % 4], beat * 4, step); swarm(ctx, st.music, t, ROOTS[bar % 4], beat * 4, step); }
      if (i === 11) bass(ctx, st.music, t, ROOTS[bar % 4] * (bar % 2 ? 1.5 : 1.19), beat * 1);
    }
    st.next += step;
    st.step++;
  }
};

export const beatOn = () => !!st;

export const startBeat = () => {
  if (st) return;
  const { ctx, out } = getAudio();
  const bus = ctx.createGain();
  const now = ctx.currentTime;
  // Round 309: quiet but audible within a few seconds (it used to stay near-silent for ~25s), then a slow rise to full
  const k = window.__beatScale || 1;
  bus.gain.setValueAtTime(0.0001, now);
  bus.gain.linearRampToValueAtTime(MAX * 0.14, now + 4 * k);
  bus.gain.linearRampToValueAtTime(MAX, now + RISE * k);
  const tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 5200;
  bus.connect(tone).connect(out);
  const drums = ctx.createGain(); drums.gain.value = 0.9; drums.connect(bus);
  const music = ctx.createGain(); music.gain.value = 0.8; music.connect(bus);
  const verb = ctx.createDelay(1); verb.delayTime.value = 0.23;
  const fb = ctx.createGain(); fb.gain.value = 0.35;
  const vf = ctx.createBiquadFilter(); vf.type = "lowpass"; vf.frequency.value = 2200;
  verb.connect(vf).connect(fb).connect(verb); vf.connect(bus);
  const noise = noiseBuf(ctx, 2);
  const crackle = ctx.createBufferSource();
  const cb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), cd = cb.getChannelData(0);
  for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.0009 ? rand(-0.7, 0.7) : (Math.random() * 2 - 1) * 0.012;
  crackle.buffer = cb; crackle.loop = true;
  const cg = ctx.createGain(); cg.gain.value = 0.2;
  crackle.connect(cg).connect(bus); crackle.start();
  st = { bus, drums, music, verb, fb, noise, crackle, next: ctx.currentTime + 0.1, t0: ctx.currentTime + 0.1, step: 0 };
  st.timer = setInterval(schedule, 60);
  window.__beatOn = true;
  window.__beatGain = () => st?.bus.gain.value ?? 0;
  window.dispatchEvent(new Event("beat:change"));
};

export const stopBeat = (secs = 4) => {
  if (!st) return;
  const { ctx } = getAudio();
  const s = st;
  st = null;
  window.__beatOn = false;
  window.dispatchEvent(new Event("beat:change"));
  clearInterval(s.timer);
  const t = ctx.currentTime;
  s.bus.gain.cancelScheduledValues(t);
  s.bus.gain.setValueAtTime(Math.max(0.0001, s.bus.gain.value), t);
  s.bus.gain.exponentialRampToValueAtTime(0.0001, t + secs);
  setTimeout(() => { try { s.crackle.stop(); } catch { /* stopped */ } s.fb.gain.value = 0; s.bus.disconnect(); }, secs * 1000 + 300);
};

export const toggleBeat = () => (st ? stopBeat() : startBeat());

export const useBeatOn = () => {
  const [on, setOn] = useState(beatOn);
  useEffect(() => {
    const f = () => setOn(beatOn());
    window.addEventListener("beat:change", f);
    return () => window.removeEventListener("beat:change", f);
  }, []);
  return on;
};

// Round 324: where the beat is, in sixteenths since it started (braindance's visuals move with it)
export const beatSteps = () => (st ? (getAudio().ctx.currentTime - st.t0) / (60 / BPM / 4) : null);
export const KICK_STEPS = [0, 7, 10];
// Round 327: 0 until the beat reaches full volume (~75 s), then rises gently to 1 over the next 20 s
export const beatBurst = () => {
  const s = beatSteps();
  if (s === null || !st) return 0;
  const age = s * (60 / BPM / 4), full = RISE * (window.__beatScale || 1);
  return Math.max(0, Math.min(1, (age - full) / (20 * (window.__beatScale || 1))));
};
export { BPM as BEAT_BPM };
