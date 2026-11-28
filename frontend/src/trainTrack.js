import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const noise = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  return b;
};

const white = (ctx, secs) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

// faint distant train horn: noise through narrow resonances on a minor chord, two long blasts
const HORN = [311, 370, 466];
const horn = (ctx, dest, buf) => {
  const t0 = ctx.currentTime + 0.1;
  [[0, 1.6], [2.1, 2.4]].forEach(([at, len]) => HORN.forEach((f) => {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
    bp.Q.value = 40;
    const g = ctx.createGain();
    const t = t0 + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(window.__hornPeak || 0.7, t + 0.35);
    g.gain.setValueAtTime(window.__hornPeak || 0.7, t + len - 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    s.connect(bp).connect(g).connect(dest);
    s.start(t, Math.random());
    s.stop(t + len + 0.1);
  }));
  window.__trainHorns = (window.__trainHorns || 0) + 1;
};

const hitLayer = (ctx, dest, buf, t, { type, freq, q, peak, decay }) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random());
  s.stop(t + decay + 0.05);
};

const ping = (ctx, dest, t, freq, peak, decay) => {
  const o = ctx.createOscillator();
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + decay + 0.05);
};

// steel wheel over a rail joint: dull low thump plus a short inharmonic metal ring (no hollow woody knock, which reads as hooves)
const RING = [910, 1370, 1840];
const clack = (ctx, dest, buf, t, peak) => {
  hitLayer(ctx, dest, buf, t, { type: "lowpass", freq: 130, q: 0.7, peak: peak * 0.7, decay: 0.07 });
  hitLayer(ctx, dest, buf, t, { type: "highpass", freq: 1500, q: 0.7, peak: peak * 0.06, decay: 0.025 });
  RING.forEach((f, i) => ping(ctx, dest, t, f * (1 + (Math.random() - 0.5) * 0.01), peak * (0.05 - i * 0.012), 0.14 - i * 0.03));
};

// visitor's train volume (0-1.5), separate from the music
const KEY = "sleep-site-train-volume";
export const trainLevel = { v: Math.min(1.5, Math.max(0, Number.isFinite(Number(localStorage.getItem(KEY) ?? 1)) ? Number(localStorage.getItem(KEY) ?? 1) : 1)), node: null };
const SKEY = "sleep-site-train-speed";
export const TRAIN_SPEEDS = { slower: 0.7, steady: 1, faster: 1.4 };
trainLevel.speed = TRAIN_SPEEDS[localStorage.getItem(SKEY)] ? localStorage.getItem(SKEY) : "steady";
export const setTrainSpeed = (k) => {
  trainLevel.speed = k;
  localStorage.setItem(SKEY, k);
  window.__trainSpeed = k;
};
const rate = () => TRAIN_SPEEDS[trainLevel.speed];

export const setTrainVolume = (v) => {
  v = Math.min(1.5, Math.max(0, v));
  trainLevel.v = v;
  localStorage.setItem(KEY, String(v));
  window.__trainVolume = v;
  const n = trainLevel.node;
  if (n) n.gain.setTargetAtTime(v, n.context.currentTime, 0.1);
};

const BASE = 0.38;

export const useTrainTrack = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, post } = getAudio();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(BASE, ctx.currentTime + 4);
    // far away: highs dulled by distance, a wide night-air reverb, and a slow approach/recede swell
    const air = ctx.createBiquadFilter();
    air.type = "lowpass";
    air.frequency.value = 1800;
    const vol = ctx.createGain();
    vol.gain.value = trainLevel.v;
    const pan = ctx.createStereoPanner();
    vol.connect(pan).connect(post);
    trainLevel.node = vol;
    bus.connect(air).connect(vol);
    const len = Math.ceil(ctx.sampleRate * 1.5);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 7;
    const far = ctx.createBiquadFilter();
    far.type = "lowpass";
    far.frequency.value = 1000;
    // only the clacks echo into the night, so the tail reads as distance, not more rumble
    const hits = ctx.createGain();
    hits.connect(bus);
    hits.connect(verb).connect(far).connect(wet).connect(vol);
    const meter = ctx.createAnalyser();
    meter.fftSize = 2048;
    bus.connect(meter);
    const md = new Float32Array(meter.fftSize);
    let peakDb = -120;
    const mid = setInterval(() => {
      meter.getFloatTimeDomainData(md);
      let sum = 0, pk = 0;
      for (const v of md) { sum += v * v; pk = Math.max(pk, Math.abs(v)); }
      const rms = 20 * Math.log10(Math.sqrt(sum / md.length) || 1e-6);
      peakDb = Math.max(peakDb, 20 * Math.log10(pk || 1e-6));
      window.__trainLevel = { rmsDb: Math.round(rms), peakDb: Math.round(peakDb) };
    }, 250);
    const buf = noise(ctx, 3);
    const hit = white(ctx, 2);
    const rumble = ctx.createBufferSource();
    rumble.buffer = buf;
    rumble.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    const rg = ctx.createGain();
    rg.gain.value = 0.45;
    rumble.connect(lp).connect(rg).connect(bus);
    // sub weight for headphones
    const sub = ctx.createBiquadFilter();
    sub.type = "lowpass";
    sub.frequency.value = 80;
    const sg = ctx.createGain();
    sg.gain.value = 0.5;
    rumble.connect(sub).connect(sg).connect(bus);
    // rail hum in the range laptop speakers can play
    const hum = ctx.createBiquadFilter();
    hum.type = "bandpass";
    hum.frequency.value = 380;
    hum.Q.value = 1.2;
    const hg = ctx.createGain();
    hg.gain.value = 0.08;
    rumble.connect(hum).connect(hg).connect(bus);
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.025;
    const depth = ctx.createGain();
    depth.gain.value = 0.15;
    const hDepth = ctx.createGain();
    hDepth.gain.value = 0.03;
    // steady steel-wheel roll on the rails, a train's continuous roar rather than separate footfalls
    const roll = ctx.createBiquadFilter();
    roll.type = "bandpass";
    roll.frequency.value = 700;
    roll.Q.value = 0.8;
    const rlg = ctx.createGain();
    rlg.gain.value = 0.05;
    rumble.connect(roll).connect(rlg).connect(bus);
    swell.connect(depth).connect(rg.gain);
    swell.connect(hDepth).connect(hg.gain);
    swell.start();
    rumble.start();
    let hornTimer;
    const hornLoop = () => {
      if (ctx.state === "running" && !audioStop.on) horn(ctx, hits, hit);
      hornTimer = setTimeout(hornLoop, (60000 + Math.random() * 120000) / (window.__hornSpeed || 1));
    };
    hornTimer = setTimeout(hornLoop, (25000 + Math.random() * 20000) / (window.__hornSpeed || 1));
    // now and then the train passes closer: louder, brighter, drier, then fades back into the distance
    let passTimer;
    const pass = () => {
      if (ctx.state === "running" && !audioStop.on) {
        const PASS = 40 / rate();
        const t = ctx.currentTime;
        const ramp = (param, base, peak) => {
          param.cancelScheduledValues(t);
          param.setValueAtTime(base, t);
          param.linearRampToValueAtTime(peak, t + PASS * 0.45);
          param.linearRampToValueAtTime(peak, t + PASS * 0.55);
          param.linearRampToValueAtTime(base, t + PASS);
        };
        ramp(bus.gain, BASE, BASE + 0.3 / Math.max(1, trainLevel.v));
        ramp(air.frequency, 1800, 3600);
        ramp(wet.gain, 7, 5);
        window.__trainPasses = (window.__trainPasses || 0) + 1;
        window.__trainPassAt = Date.now();
        // crosses in front: drifts from one ear, through the middle at its closest, to the other
        const side = Math.random() < 0.5 ? -1 : 1;
        pan.pan.cancelScheduledValues(t);
        pan.pan.setValueAtTime(pan.pan.value, t);
        pan.pan.linearRampToValueAtTime(side * 0.75, t + PASS * 0.2);
        pan.pan.linearRampToValueAtTime(-side * 0.75, t + PASS * 0.8);
        pan.pan.linearRampToValueAtTime(0, t + PASS);
        window.__trainPassSide = side;
        window.dispatchEvent(new CustomEvent("train-pass", { detail: { secs: PASS } }));
      }
      passTimer = setTimeout(pass, (120000 + Math.random() * 120000) / rate() / (window.__passSpeed || 1));
    };
    passTimer = setTimeout(pass, (60000 + Math.random() * 30000) / rate() / (window.__passSpeed || 1));
    // clickety-clack: two bogies cross each joint (da-da ... da-da), then a car length of rolling, evenly timed
    const PERIOD = 2.1;
    // speed scales the whole car pattern evenly, so the da-da ... da-da shape never changes
    let next = ctx.currentTime + 0.3;
    const id = setInterval(() => {
      while (next < ctx.currentTime + 0.6) {
        const k = 1 / rate();
        clack(ctx, hits, hit, next, 1);
        clack(ctx, hits, hit, next + 0.085 * k, 0.9);
        clack(ctx, hits, hit, next + 0.36 * k, 1);
        clack(ctx, hits, hit, next + 0.445 * k, 0.9);
        next += PERIOD * k;
        window.__trainClacks = (window.__trainClacks || 0) + 1;
      }
    }, 200);
    window.__trainOn = true;
    return () => {
      clearInterval(id);
      clearTimeout(hornTimer);
      clearTimeout(passTimer);
      if (trainLevel.node === vol) trainLevel.node = null;
      clearInterval(mid);
      window.__trainOn = false;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      wet.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      wet.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => { rumble.stop(); swell.stop(); bus.disconnect(); air.disconnect(); hits.disconnect(); verb.disconnect(); far.disconnect(); wet.disconnect(); vol.disconnect(); pan.disconnect(); }, 2500);
    };
  }, [on]);
};
