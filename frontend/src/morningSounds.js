import { useEffect } from "react";
import { audioStop, getAudio } from "@/audio";
import { CALLS } from "@/birdSounds";

const rand = (a, b) => a + Math.random() * (b - a);
const live = (ctx) => !audioStop.on && ctx.state === "running";

const noise = (ctx, bus, type, freq, gain, q = 0.7) => {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = buf; s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  s.connect(f).connect(g).connect(bus);
  s.start();
  return { s, f, g };
};

const pad = (ctx, bus, freqs, gain, type = "sine") => freqs.map((fr) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = fr; o.detune.value = rand(-6, 6);
  g.gain.value = gain;
  o.connect(g).connect(bus);
  o.start();
  return o;
});

const lfo = (ctx, param, rate, depth) => {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.frequency.value = rate; g.gain.value = depth;
  o.connect(g).connect(param); o.start();
  return o;
};

const tap = (ctx, bus, t, freq, len, peak, type = "bandpass") => {
  const n = Math.ceil(ctx.sampleRate * len);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.value = peak;
  s.connect(f).connect(g).connect(bus);
  s.start(t);
};

// each builder returns { stop } with all its nodes and timers
const BUILD = {
  hypnopompia(ctx, bus) {
    const dream = ctx.createGain(); dream.connect(bus);
    const now = ctx.currentTime;
    dream.gain.setValueAtTime(0.05, now);
    dream.gain.linearRampToValueAtTime(0.004, now + 75);
    const os = pad(ctx, dream, [196, 293.7, 392, 466.2], 0.25, "triangle");
    const l = lfo(ctx, dream.gain, 0.07, 0.01);
    const tone = noise(ctx, bus, "lowpass", 300, 0.0001);
    tone.g.gain.linearRampToValueAtTime(0.014, now + 75);
    return { nodes: [...os, l, tone.s] };
  },
  inertia(ctx, bus) {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.connect(bus);
    const now = ctx.currentTime;
    lp.frequency.setValueAtTime(180, now);
    lp.frequency.exponentialRampToValueAtTime(3200, now + 100);
    const os = pad(ctx, lp, [110, 164.8, 220, 277.2], 0.018, "sawtooth");
    return { nodes: os };
  },
  chorus(ctx, bus) {
    const pans = Array.from({ length: 10 }, (_, i) => { const p = ctx.createStereoPanner(); p.pan.value = -0.9 + i * 0.2; p.connect(bus); return p; });
    const start = performance.now();
    window.__chorusVoices = 0;
    let timer;
    const sing = () => {
      const el = performance.now() - start;
      const n = el < 6000 ? 0 : Math.min(10, Math.floor((el - 6000) / 9000) + 1);
      window.__chorusVoices = n;
      if (n > 0 && live(ctx)) {
        const i = Math.floor(Math.random() * n);
        CALLS[i % CALLS.length](ctx, pans[i], ctx.currentTime + 0.05);
      }
      timer = setTimeout(sing, n ? rand(2600, 4200) / n : 1000);
    };
    timer = setTimeout(sing, 1000);
    return { nodes: [], stop: () => { clearTimeout(timer); window.__chorusVoices = 0; } };
  },
  openwindow(ctx, bus) {
    const breeze = noise(ctx, bus, "bandpass", 700, 0.025, 0.5);
    const l1 = lfo(ctx, breeze.g.gain, 0.07, 0.018);
    const l2 = lfo(ctx, breeze.f.frequency, 0.05, 250);
    const traffic = noise(ctx, bus, "lowpass", 140, 0.03);
    const l3 = lfo(ctx, traffic.g.gain, 0.03, 0.02);
    return { nodes: [breeze.s, traffic.s, l1, l2, l3] };
  },
  kettle(ctx, bus) {
    const rumble = noise(ctx, bus, "lowpass", 220, 0);
    const hiss = noise(ctx, bus, "bandpass", 2500, 0, 0.6);
    let timer;
    const cycle = () => {
      const t = ctx.currentTime;
      [rumble.g.gain, hiss.g.gain].forEach((g) => { g.cancelScheduledValues(t); g.setValueAtTime(0, t); });
      rumble.g.gain.linearRampToValueAtTime(0.05, t + 38);
      hiss.g.gain.linearRampToValueAtTime(0.012, t + 38);
      rumble.g.gain.setTargetAtTime(0, t + 40, 0.4);
      hiss.g.gain.setTargetAtTime(0, t + 40, 0.6);
      tap(ctx, bus, t + 40, 2800, 0.03, 0.25, "highpass");
      tap(ctx, bus, t + 46, 900, 0.05, 0.08);
      timer = setTimeout(cycle, 60000);
    };
    timer = setTimeout(cycle, 5000);
    return { nodes: [rumble.s, hiss.s], stop: () => clearTimeout(timer) };
  },
  walk(ctx, bus) {
    const wind = noise(ctx, bus, "lowpass", 500, 0.012);
    const l = lfo(ctx, wind.g.gain, 0.06, 0.008);
    let n = 0;
    const id = setInterval(() => {
      if (!live(ctx)) return;
      n++;
      const t = ctx.currentTime;
      tap(ctx, bus, t, rand(1800, 2600), 0.12, 0.2);
      tap(ctx, bus, t + 0.03, 4500, 0.08, 0.06, "highpass");
      if (n % 3 === 0) tap(ctx, bus, t + 0.3, 600, 0.6, 0.03, "lowpass");
    }, 900);
    return { nodes: [wind.s, l], stop: () => clearInterval(id) };
  },
  // Round 215: a new soft dream music each visit: random root and scale, slow bell-like tones over a low drone
  dreaming(ctx, bus) {
    const root = 110 * 2 ** (Math.floor(rand(0, 12)) / 12);
    const scale = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 3, 7, 8], [0, 4, 6, 7, 11]][Math.floor(rand(0, 4))];
    const drone = ctx.createGain(); drone.gain.value = 0.5; drone.connect(bus);
    const os = pad(ctx, drone, [root / 2, root * 0.75], 0.012);
    const l = lfo(ctx, drone.gain, 0.04, 0.25);
    const verb = ctx.createDelay(1.2); verb.delayTime.value = rand(0.4, 0.9);
    const fb = ctx.createGain(); fb.gain.value = 0.45;
    verb.connect(fb).connect(verb); verb.connect(bus);
    let timer;
    const bell = () => {
      if (live(ctx)) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = root * 2 ** (scale[Math.floor(rand(0, scale.length))] / 12) * [1, 2, 2, 4][Math.floor(rand(0, 4))];
        const t = ctx.currentTime;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.03, t + rand(0.3, 1.2));
        g.gain.exponentialRampToValueAtTime(0.0001, t + rand(4, 8));
        o.connect(g); g.connect(bus); g.connect(verb);
        o.start(t); o.stop(t + 9);
      }
      timer = setTimeout(bell, rand(2500, 7000));
    };
    timer = setTimeout(bell, 2000);
    return { nodes: [...os, l], stop: () => { clearTimeout(timer); fb.gain.value = 0; } };
  },
  madeit(ctx, bus) {
    const g = ctx.createGain(); g.connect(bus);
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 10);
    const os = pad(ctx, g, [130.8, 196, 261.6, 329.6], 0.02);
    const l = lfo(ctx, g.gain, 0.08, 0.2);
    return { nodes: [...os, l] };
  },
};

// Round 201: site-made sound for the seven new morning modes
export const useMorningSounds = (id, on) => {
  useEffect(() => {
    if (!on || !BUILD[id]) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 3);
    bus.connect(out);
    const b = BUILD[id](ctx, bus);
    window.__morningSound = id;
    return () => {
      b.stop?.();
      window.__morningSound = null;
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0, t, 0.2);
      setTimeout(() => { b.nodes.forEach((x) => { try { x.stop(); } catch { /* stopped */ } }); bus.disconnect(); }, 1500);
    };
  }, [id, on]);
};
