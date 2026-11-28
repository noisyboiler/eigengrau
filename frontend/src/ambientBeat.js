import { useEffect, useState } from "react";
import { getAudio } from "@/audio";

const FADE_IN = 40;
const LEVEL = 0.34;
// variation 0 is the original Apollo piece; each next one is darker and deeper, ending on the deepest
const VARIATIONS = [
  { name: "apollo", bar: 5, drone: [36.71, 55, 73.42], padCut: 650, wind: 0.05,
    chords: [[146.83, 220, 293.66, 369.99], [123.47, 185, 246.94, 293.66], [130.81, 196, 261.63, 329.63], [110, 164.81, 220, 277.18]],
    glide: [440, 369.99, 554.37, 493.88, 587.33] },
  { name: "re-entry", bar: 5.5, drone: [32.7, 49, 65.41], padCut: 580, wind: 0.055,
    chords: [[130.81, 196, 261.63, 329.63], [110, 164.81, 220, 261.63], [87.31, 130.81, 174.61, 220], [98, 146.83, 196, 246.94]],
    glide: [392, 523.25, 440, 659.25] },
  { name: "lunar", bar: 6, drone: [27.5, 41.2, 55], padCut: 500, wind: 0.065,
    chords: [[87.31, 130.81, 174.61, 220], [98, 146.83, 196, 246.94], [110, 164.81, 220, 261.63], [82.41, 123.47, 164.81, 196]],
    glide: [329.63, 392, 440, 523.25] },
  { name: "deep field", bar: 7, drone: [24.5, 36.71, 49], padCut: 420, wind: 0.075,
    chords: [[98, 146.83, 196, 233.08], [77.78, 116.54, 155.56, 196], [116.54, 174.61, 233.08, 293.66], [87.31, 130.81, 174.61, 220]],
    glide: [293.66, 349.23, 392, 466.16] },
  { name: "abyss", bar: 8, drone: [20.6, 30.87, 41.2], padCut: 340, wind: 0.085,
    chords: [[82.41, 123.47, 164.81, 196], [73.42, 110, 146.83, 174.61], [65.41, 98, 130.81, 164.81], [61.74, 92.5, 123.47, 146.83]],
    glide: [246.94, 220, 293.66, 196] },
  // Round 175: the deepest hours; reached last, then the apollo turns stay here
  { name: "nadir", bar: 9, drone: [18.35, 27.5, 36.71], padCut: 280, wind: 0.09,
    chords: [[73.42, 87.31, 110, 130.81], [65.41, 77.78, 98, 116.54], [61.74, 73.42, 92.5, 110], [55, 65.41, 82.41, 98]],
    glide: [196, 174.61, 220, 164.81] },
];
// Round 173: two more soundtracks; the music rotates apollo -> lullaby -> machinery -> apollo (one step darker) ...
const music = (ctx, dest, t, f, len, peak) => {
  const o = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o2.type = "sine";
  o.frequency.value = f;
  o2.frequency.value = f * 2.005;
  const g2 = ctx.createGain();
  g2.gain.value = 0.18;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  o2.connect(g2).connect(g);
  g.connect(dest);
  [o, o2].forEach((x) => { x.start(t); x.stop(t + len + 0.1); });
};
const LULLABY_NOTES = [349.23, 392, 440, 523.25, 587.33, 698.46];
const lullabyExtra = (ctx, dest, t, bar, v) => {
  // a slow, soft music-box line: one or two warm notes per bar, never a steady tune
  if (Math.random() < 0.75) music(ctx, dest, t + Math.random() * 1.5, LULLABY_NOTES[Math.floor(Math.random() * LULLABY_NOTES.length)], 5, 0.03);
  if (bar % 2 === 1 && Math.random() < 0.5) music(ctx, dest, t + v.bar * 0.55, LULLABY_NOTES[Math.floor(Math.random() * 3)], 6, 0.022);
};
const clank = (ctx, dest, buf, t) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 28;
  f.frequency.value = 900 + Math.random() * 1500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
  s.connect(f).connect(g).connect(dest);
  s.start(t);
  s.stop(t + 2.3);
};
const machineryExtra = (ctx, dest, t, bar, v, buf) => {
  // far-off metal ticks and knocks, now and then, heard through the night air
  if (Math.random() < 0.55) clank(ctx, dest, buf, t + Math.random() * v.bar);
  if (bar % 3 === 0 && Math.random() < 0.4) glide(ctx, dest, t + 1, v.glide, 0.018);
};
const SOUNDTRACKS = {
  lullaby: { name: "lullaby", bar: 6, drone: [43.65, 65.41, 87.31], droneCut: 300, padCut: 900, wind: 0.025, padLevel: 0.08,
    chords: [[174.61, 220, 261.63, 349.23], [116.54, 174.61, 233.08, 293.66], [130.81, 196, 261.63, 329.63], [146.83, 220, 293.66, 349.23]],
    glide: [], extra: lullabyExtra },
  machinery: { name: "machinery", bar: 6.5, drone: [49, 98, 147], droneType: "sawtooth", droneCut: 170, padCut: 360, wind: 0.13, padLevel: 0.085,
    chords: [[110, 116.54, 155.56, 233.08], [103.83, 146.83, 155.56, 207.65], [92.5, 130.81, 138.59, 196], [98, 138.59, 146.83, 207.65]],
    glide: [1567.98, 1479.98, 1661.22], extra: machineryExtra },
};
const ROTATION = ["apollo", "lullaby", "machinery"];
// seconds each soundtrack plays, including the blend into the next (Round 176)
const TURN = { apollo: 300, lullaby: 120, machinery: 120 };
const night = { vi: 0, ti: 0 };
const BLEND = 40;
const CURVE = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i / 512) - 1) * 1.3));

const noise = (ctx, secs) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

const space = (ctx, secs = 5) => {
  const len = ctx.sampleRate * secs;
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const v = ctx.createConvolver();
  v.buffer = b;
  return v;
};

const lfo = (ctx, hz, amt, target, at) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = hz;
  g.gain.value = amt;
  o.connect(g).connect(target);
  o.start(at);
  return o;
};

const pad = (ctx, dest, wobble, freqs, t, dur, level = 0.09) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + dur * 0.5);
  g.gain.linearRampToValueAtTime(0, t + dur);
  g.connect(dest);
  freqs.forEach((f) => [-13, 0, 11].forEach((det, i) => {
    const o = ctx.createOscillator();
    o.type = i === 1 ? "triangle" : "sine";
    o.frequency.value = f;
    o.detune.value = det;
    wobble.connect(o.detune);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.1);
  }));
};

const glide = (ctx, dest, t, notes, peak = 0.035) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const from = notes[Math.floor(Math.random() * notes.length)];
  const to = notes[Math.floor(Math.random() * notes.length)];
  o.type = "sine";
  o.frequency.setValueAtTime(from, t);
  o.frequency.linearRampToValueAtTime(from, t + 4);
  o.frequency.exponentialRampToValueAtTime(to, t + 10);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 5);
  g.gain.linearRampToValueAtTime(0, t + 16);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + 16.2);
};

const swell = (ctx, dest, buf, t, dur) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 6;
  f.frequency.setValueAtTime(320, t);
  f.frequency.linearRampToValueAtTime(620, t + dur * 0.4);
  f.frequency.linearRampToValueAtTime(320, t + dur);
  // even, breathing pulse: soft rise then a longer fall, the same every time
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.32, t + dur * 0.4);
  g.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t);
  s.stop(t + dur + 0.1);
};

// one variation: drone, pads, wind, glides, swells; fades in over `blend` seconds
const voice = (ctx, send, wobble, v, now, blend) => {
  const vg = ctx.createGain();
  vg.gain.setValueAtTime(blend ? 0 : 1, now);
  if (blend) vg.gain.linearRampToValueAtTime(1, now + blend);
  vg.connect(send);
  const nodes = [];
  const droneF = ctx.createBiquadFilter();
  droneF.type = "lowpass";
  droneF.frequency.value = v.droneCut || 260;
  droneF.Q.value = 5;
  nodes.push(lfo(ctx, 0.03, v.droneType ? 50 : 160, droneF.frequency, now));
  const droneG = ctx.createGain();
  droneG.gain.value = v.droneType ? 0.27 : 0.22;
  droneF.connect(droneG).connect(vg);
  v.drone.forEach((f, i) => [-6, 6].forEach((det) => {
    const o = ctx.createOscillator();
    o.type = v.droneType || (i === 0 ? "triangle" : "sine");
    o.frequency.value = f;
    o.detune.value = v.droneType ? det * 0.6 : det;
    wobble.connect(o.detune);
    o.connect(droneF);
    o.start(now);
    nodes.push(o);
  }));
  const padF = ctx.createBiquadFilter();
  padF.type = "lowpass";
  padF.frequency.value = v.padCut;
  nodes.push(lfo(ctx, 0.02, 250, padF.frequency, now));
  padF.connect(vg);
  const wind = ctx.createBufferSource();
  wind.buffer = noise(ctx, 4);
  wind.loop = true;
  const windF = ctx.createBiquadFilter();
  windF.type = "bandpass";
  windF.frequency.value = 500;
  windF.Q.value = 1.4;
  nodes.push(lfo(ctx, 0.017, 300, windF.frequency, now));
  const windG = ctx.createGain();
  windG.gain.value = v.wind;
  wind.connect(windF).connect(windG).connect(vg);
  wind.start(now);
  nodes.push(wind);
  const buf = noise(ctx, 2);
  let bar = 0;
  let next = now + 0.5;
  let fading = false;
  const loop = () => {
    while (next < ctx.currentTime + 0.5) {
      if (bar % 4 === 0) pad(ctx, padF, wobble, v.chords[(bar / 4) % v.chords.length], next, v.bar * 4.5, v.padLevel);
      if (bar % 4 === 2 && !v.extra) glide(ctx, vg, next + v.bar / 2, v.glide);
      v.extra?.(ctx, vg, next, bar, v, buf);
      swell(ctx, vg, buf, next, v.bar);
      if (!fading) window.__swellAt = next;
      next += v.bar;
      bar++;
    }
  };
  const id = setInterval(loop, 200);
  loop();
  const kill = () => {
    clearInterval(id);
    nodes.forEach((x) => { try { x.stop(); } catch { /* stopped */ } });
    vg.disconnect();
  };
  const fade = (t, secs) => {
    vg.gain.cancelScheduledValues(t);
    vg.gain.setValueAtTime(vg.gain.value, t);
    vg.gain.linearRampToValueAtTime(0, t + secs);
    fading = true;
    // stop scheduling once silent; ringing pads/tails die out before the full kill
    setTimeout(() => clearInterval(id), secs * 1000);
    setTimeout(kill, (secs + v.bar * 4.5 + 1) * 1000);
  };
  return { fade, kill };
};

export const ambientDuck = { fn: null };
// user volume trim (Now Sleep clicks), 0..1
export const ambientLevel = { v: 1, apply: null };
export const setAmbientLevel = (v) => { ambientLevel.v = v; window.__ambientTrim = v; ambientLevel.apply?.(); };
const start = () => {
  const { ctx, out } = getAudio();
  const now = ctx.currentTime;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(LEVEL * ambientLevel.v, now + FADE_IN * (window.__ambientScale || 1));
  const tape = ctx.createWaveShaper();
  tape.curve = CURVE;
  const dark = ctx.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 2600;
  tape.connect(dark).connect(bus).connect(out);
  const verb = space(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.85;
  verb.connect(wet).connect(tape);
  const dry = ctx.createGain();
  dry.gain.value = 0.6;
  dry.connect(tape);
  const send = ctx.createGain();
  send.connect(dry);
  send.connect(verb);
  const wobble = ctx.createGain();
  const nodes = [lfo(ctx, 0.11, 7, wobble, now)];
  const scale = window.__ambientVarScale || 1;
  let vi = night.vi;
  let ti = night.ti;
  const pick = () => (ROTATION[ti] === "apollo" ? VARIATIONS[vi] : SOUNDTRACKS[ROTATION[ti]]);
  let cur = voice(ctx, send, wobble, pick(), now, 0);
  const show = () => {
    window.__ambientTrack = ROTATION[ti];
    window.__ambientVariation = pick().name;
  };
  // every few minutes blend into the next soundtrack; each return to apollo is one step darker (until nadir)
  let turn;
  const queue = () => { turn = setTimeout(advance, TURN[ROTATION[ti]] * 1000 * scale); };
  const advance = () => {
    if (ctx.state !== "running") { turn = setTimeout(advance, 5000 * scale); return; }
    const old = cur;
    ti = (ti + 1) % ROTATION.length;
    if (ROTATION[ti] === "apollo") vi = Math.min(vi + 1, VARIATIONS.length - 1);
    night.vi = vi;
    night.ti = ti;
    const t = ctx.currentTime;
    cur = voice(ctx, send, wobble, pick(), t, BLEND * scale);
    old.fade(t, BLEND * scale);
    show();
    window.__ambientVariations = (window.__ambientVariations || 0) + 1;
    queue();
  };
  show();
  queue();
  window.__ambientOn = true;
  window.__ambientLevel = LEVEL;
  window.__ambientStyle = "apollo";
  ambientDuck.fn = () => {
    const n = ctx.currentTime;
    bus.gain.cancelScheduledValues(n);
    bus.gain.setValueAtTime(bus.gain.value, n);
    bus.gain.linearRampToValueAtTime(LEVEL * ambientLevel.v * 0.15, n + 0.08);
    bus.gain.setValueAtTime(LEVEL * ambientLevel.v * 0.15, n + 1.2);
    bus.gain.linearRampToValueAtTime(LEVEL * ambientLevel.v, n + 5);
    window.__ambientDucks = (window.__ambientDucks || 0) + 1;
  };
  ambientLevel.apply = () => {
    const n = ctx.currentTime;
    bus.gain.cancelScheduledValues(n);
    bus.gain.setValueAtTime(bus.gain.value, n);
    bus.gain.linearRampToValueAtTime(LEVEL * ambientLevel.v, n + 1.5);
  };
  return () => {
    ambientLevel.apply = null;
    ambientDuck.fn = null;
    clearTimeout(turn);
    window.__ambientOn = false;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => { cur.kill(); nodes.forEach((x) => { try { x.stop(); } catch { /* stopped */ } }); bus.disconnect(); }, 2000);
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
