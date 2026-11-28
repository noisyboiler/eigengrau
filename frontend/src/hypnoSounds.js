import { useEffect } from "react";
import { getAudio, audioStop, maybeEcho } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);
export const hypno = { flashAt: 0, flashes: 0, sleep: false };

const noiseBuf = (ctx, secs, crackle = 0) => {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = crackle ? (Math.random() < crackle ? Math.random() * 2 - 1 : 0) : Math.random() * 2 - 1;
  return b;
};

const burst = (ctx, dest, { secs, type, freq, q = 0.7, peak, attack = 0.002, sweepTo, delay = 0, crackle = 0 }) => {
  const n = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf(ctx, secs, crackle);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, n);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, n + secs);
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, n);
  g.gain.exponentialRampToValueAtTime(peak, n + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, n + secs);
  s.connect(f).connect(g).connect(dest);
  s.start(n);
  s.stop(n + secs + 0.05);
};

const flash = (strong = false, forced = false) => { hypno.flashAt = performance.now(); hypno.flashes += 1; hypno.strong = strong; hypno.forced = forced; };

const rooms = new WeakMap();
const roomVerb = (ctx, dest) => {
  if (rooms.has(dest)) return rooms.get(dest);
  const len = Math.ceil(ctx.sampleRate * 1.1);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  }
  const node = ctx.createConvolver();
  node.buffer = ir;
  node.connect(dest);
  rooms.set(dest, node);
  return node;
};

// per-sound input: slight random pan, optional room, auto-cleanup
const voice = (ctx, dest, { wet = 0.35, pan = rand(-0.5, 0.5), lp = 0, life = 3000 } = {}) => {
  const n = ctx.currentTime;
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(dest);
  let head = p;
  if (lp) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(lp, n);
    f.connect(p);
    head = f;
  }
  const w = ctx.createGain();
  w.gain.value = wet;
  if (wet) head.connect(w).connect(roomVerb(ctx, dest));
  setTimeout(() => { head.disconnect(); w.disconnect(); p.disconnect(); }, life);
  return head;
};

// procedurally rendered buffer, fn(t, T) -> sample
const render = (ctx, dest, secs, fn, delay = 0) => {
  const sr = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.ceil(sr * secs), sr);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = fn(i / sr, secs);
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.connect(dest);
  s.start(ctx.currentTime + delay);
};
const fade = (t, T, a = 0.03, r = 0.15) => Math.min(1, t / a, (T - t) / r);
const D = () => rand(0.5, 1);
const nz = () => Math.random() * 2 - 1;

const boom = (ctx, d, strong = false) => {
  const T = D();
  const n = ctx.currentTime;
  const muffle = ctx.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.setValueAtTime(rand(1200, 1800), n);
  muffle.frequency.exponentialRampToValueAtTime(rand(250, 400), n + T);
  muffle.connect(voice(ctx, d, { wet: 0.45 }));
  burst(ctx, muffle, { secs: rand(0.3, 0.45), type: "lowpass", freq: rand(700, 1100), q: 0.4, peak: 0.6, attack: rand(0.012, 0.025) });
  for (let i = 0; i < 4; i++) burst(ctx, muffle, { secs: T * rand(0.7, 1), type: "lowpass", freq: rand(140, 380), q: 0.3, peak: rand(0.3, 0.55), attack: rand(0.04, 0.12), delay: rand(0, 0.12) });
  for (let i = 0; i < 4; i++) burst(ctx, muffle, { secs: rand(0.2, 0.4), type: "bandpass", freq: rand(250, 800), q: 0.6, peak: rand(0.06, 0.14), attack: 0.03, delay: rand(0.1, T - 0.3), crackle: 0.04 });
  setTimeout(() => muffle.disconnect(), 3000);
  flash(strong);
  window.__hypnoBangs = (window.__hypnoBangs || 0) + 1;
};

// a TNT blast: sharp supersonic crack, huge low punch, roaring body, debris crackle and a long rolling rumble off the land
const tnt = (ctx, d, raw = d) => {
  const n = ctx.currentTime;
  const v = voice(ctx, d, { wet: 0.6, pan: rand(-0.15, 0.15), life: 6500 });
  // the crack goes past the compressor so it keeps its edge (still through the master limiter); the body lands just after it
  burst(ctx, voice(ctx, raw, { wet: 0.3, pan: 0 }), { secs: 0.14, type: "highpass", freq: 1400, q: 0.5, peak: 0.4, attack: 0.001 });
  const body = ctx.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.setValueAtTime(2600, n);
  body.frequency.exponentialRampToValueAtTime(260, n + 1.4);
  body.connect(v);
  burst(ctx, body, { secs: 1.5, type: "lowpass", freq: 1800, q: 0.3, peak: 0.85, attack: 0.004, delay: 0.015 });
  burst(ctx, body, { secs: 1.1, type: "bandpass", freq: 420, q: 0.5, peak: 0.45, attack: 0.01, delay: 0.035 });
  const sr = ctx.sampleRate;
  let ph = 0;
  render(ctx, v, 1.3, (t) => { ph += (2 * Math.PI * (26 + 34 * Math.exp(-t * 4))) / sr; return Math.sin(ph) * 0.9 * Math.exp(-t * 3.2) * Math.min(1, t / 0.004); }, 0.015);
  burst(ctx, v, { secs: 2.2, type: "bandpass", freq: 2200, q: 0.8, peak: 0.18, attack: 0.05, delay: 0.35, crackle: 0.015 });
  // rolling rumble off the land, long enough to carry the tail to ~3-4s
  [0.35, 0.8, 1.4, 2.0].forEach((dl, i) => burst(ctx, v, { secs: 3.4 - i * 0.3, type: "lowpass", freq: 200 - i * 35, q: 0.4, peak: 0.34 - i * 0.06, attack: 0.3, delay: dl }));
  setTimeout(() => body.disconnect(), 6500);
  flash(true);
  window.__hypnoBangs = (window.__hypnoBangs || 0) + 1;
};

const SOUNDS = {
  tnt,
  bomb: (ctx, d) => boom(ctx, d),
  jolt: (ctx, d) => {
    const g = ctx.createGain();
    g.gain.value = 1.8;
    g.connect(d);
    const v = voice(ctx, g, { wet: 0.4, pan: 0 });
    burst(ctx, v, { secs: 0.09, type: "lowpass", freq: 3000, peak: 0.9, attack: 0.002 });
    for (let i = 0; i < 3; i++) burst(ctx, v, { secs: rand(0.7, 1), type: "lowpass", freq: rand(120, 260), q: 0.4, peak: 0.6, attack: rand(0.01, 0.04), delay: rand(0, 0.06) });
    boom(ctx, g, true);
    setTimeout(() => g.disconnect(), 3000);
    window.__jolts = (window.__jolts || 0) + 1;
  },
  firework: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.5 });
    burst(ctx, v, { secs: 0.12, type: "lowpass", freq: 2500, peak: 0.6, attack: 0.002 });
    burst(ctx, v, { secs: 0.4, type: "lowpass", freq: 260, peak: 0.4, attack: 0.02 });
    burst(ctx, v, { secs: T - 0.1, type: "bandpass", freq: 2800, q: 0.5, peak: 0.45, attack: 0.05, delay: 0.1, crackle: 0.012 });
    flash();
  },
  slam: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.5 });
    burst(ctx, v, { secs: 0.35, type: "lowpass", freq: 200, peak: 0.85, attack: 0.003 });
    burst(ctx, v, { secs: 0.08, type: "bandpass", freq: 1200, q: 1, peak: 0.45, attack: 0.002 });
    burst(ctx, v, { secs: T - 0.15, type: "lowpass", freq: 600, peak: 0.12, attack: 0.02, delay: 0.1, crackle: 0.03 });
    flash();
  },
  gunshot: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.7 });
    burst(ctx, v, { secs: 0.05, type: "lowpass", freq: 3500, peak: 0.8, attack: 0.001 });
    burst(ctx, v, { secs: 0.25, type: "lowpass", freq: 900, peak: 0.5, attack: 0.004 });
    burst(ctx, v, { secs: T - 0.2, type: "lowpass", freq: 500, peak: 0.12, attack: 0.05, delay: 0.18 });
    flash();
  },
  thunder: (ctx, d) => {
    const T = rand(0.8, 1), v = voice(ctx, d, { wet: 0.5 });
    burst(ctx, v, { secs: 0.15, type: "bandpass", freq: 1200, q: 0.5, peak: 0.5, attack: 0.005 });
    for (let i = 0; i < 3; i++) burst(ctx, v, { secs: T * rand(0.6, 0.9), type: "lowpass", freq: rand(110, 250), q: 0.4, peak: rand(0.4, 0.6), attack: rand(0.05, 0.15), delay: rand(0.03, 0.15) });
    flash();
  },
  clap: (ctx, d) => {
    const v = voice(ctx, d, { wet: 0.8 });
    [0, 0.011, 0.023].forEach((t) => burst(ctx, v, { secs: 0.012, type: "bandpass", freq: 1100, q: 1.2, peak: 0.5, delay: t }));
    burst(ctx, v, { secs: 0.18, type: "bandpass", freq: 1000, q: 1, peak: 0.45, delay: 0.03 });
    burst(ctx, v, { secs: rand(0.35, 0.7), type: "bandpass", freq: 900, q: 0.8, peak: 0.08, attack: 0.02, delay: 0.1 });
  },
  wave: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.2 });
    burst(ctx, v, { secs: T, type: "lowpass", freq: 2400, sweepTo: 450, q: 0.5, peak: 0.45, attack: T * 0.25 });
    burst(ctx, v, { secs: T, type: "lowpass", freq: 180, peak: 0.35, attack: T * 0.3 });
  },
  glass: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.4 });
    burst(ctx, v, { secs: 0.07, type: "bandpass", freq: 3000, q: 1, peak: 0.5, attack: 0.001 });
    const shards = 10 + Math.floor(Math.random() * 8);
    for (let i = 0; i < shards; i++) burst(ctx, v, { secs: rand(0.05, 0.22), type: "bandpass", freq: rand(2500, 6500), q: 25, peak: 0.9, attack: 0.002, delay: rand(0.02, T - 0.25) });
  },
  fizz: (ctx, d) => burst(ctx, voice(ctx, d, { wet: 0.1 }), { secs: D(), type: "bandpass", freq: rand(2800, 4000), q: 0.7, peak: 0.3, attack: 0.08, crackle: 0.08 }),
  roar: (ctx, d) => {
    const T = D(), v = voice(ctx, d, { wet: 0.3 });
    burst(ctx, v, { secs: T, type: "lowpass", freq: 170, sweepTo: 90, q: 2, peak: 0.7, attack: T * 0.3 });
    burst(ctx, v, { secs: T, type: "bandpass", freq: 320, q: 3, peak: 0.3, attack: T * 0.4 });
  },
  whisper: (ctx, d) => {
    const v = voice(ctx, d, { wet: 0, pan: Math.random() < 0.5 ? -0.9 : 0.9 });
    const sy = 3 + Math.floor(Math.random() * 3);
    const mix = ctx.createGain();
    mix.gain.value = 1;
    [rand(900, 1400), rand(2000, 2700), rand(3200, 4200)].forEach((fr, i) => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = fr;
      bp.Q.value = 4;
      const g = ctx.createGain();
      g.gain.value = [1.4, 1, 0.6][i];
      mix.connect(bp).connect(g).connect(v);
    });
    render(ctx, mix, D(), (t, T) => {
      const k = (t / T) * sy;
      return 0.5 * Math.pow(Math.sin(Math.PI * (k % 1)), 2) * (0.6 + 0.4 * Math.sin(k * 2.3)) * nz();
    });
    setTimeout(() => mix.disconnect(), 3000);
    window.__whispers = (window.__whispers || 0) + 1;
  },
  knock: (ctx, d) => [0, 0.2, 0.4].slice(0, 2 + Math.round(Math.random())).forEach((t) =>
    burst(ctx, d, { secs: 0.1, type: "lowpass", freq: 500, peak: 0.35, delay: t })),
  footsteps: (ctx, d) => [0, 0.4, 0.8].forEach((t) => burst(ctx, d, { secs: 0.12, type: "lowpass", freq: 220, peak: 0.18, delay: t })),
};
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const play = (ctx, d, list) => {
  const r = Math.random();
  const name = r < 0.05 ? "jolt" : r < 0.1 ? "whisper" : pick(list);
  SOUNDS[name](ctx, maybeEcho(ctx, d));
  window.__ehsSound = name;
  window.__ehsLog = [...(window.__ehsLog || []), name].slice(-50);
  return name;
};
// Exploding Head Syndrome: only TNT blasts, every 60-90s, silence (and the music) in between
export const useExplodingHead = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 0;
    comp.ratio.value = 12;
    comp.attack.value = 0.001;
    comp.release.value = 0.1;
    comp.connect(out);
    let timer, silent;
    const loop = () => {
      if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
        tnt(ctx, comp, out);
        window.__ehsSound = "tnt";
        window.__ehsLog = [...(window.__ehsLog || []), "tnt"].slice(-50);
        window.__headCracks = (window.__headCracks || 0) + 1;
      }
      // music stays steady (no dip); one extra silent white flash roughly halfway to the next blast
      const gap = rand(60000, 90000) / (window.__tntSpeed || 1);
      clearTimeout(silent);
      silent = setTimeout(() => {
        if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
          flash(false, true);
          window.__headSilentFlashes = (window.__headSilentFlashes || 0) + 1;
        }
      }, gap * rand(0.42, 0.58));
      timer = setTimeout(loop, gap);
    };
    // first blast comes sooner so a new visitor isn't left waiting a minute or more
    timer = setTimeout(loop, rand(8000, 15000) / (window.__tntSpeed || 1));
    window.__headOn = true;
    return () => { clearTimeout(timer); clearTimeout(silent); window.__headOn = false; setTimeout(() => comp.disconnect(), 2500); };
  }, [on]);
};

const LOUD = ["bomb", "slam", "gunshot", "thunder", "firework", "glass"];
// no siren or buzz in any mode: both can sound like a horn (Rounds 164, 166)
const QUIET = ["fizz", "roar", "wave", "clap", "knock", "footsteps"];

export const useHypnagogia = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 0;
    comp.ratio.value = 12;
    comp.attack.value = 0.001;
    comp.release.value = 0.1;
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(comp).connect(out);
    let timer;
    const loop = () => {
      if (!audioStop.on && !hypno.sleep && ctx.state === "running") {
        window.__hypnoNoise = play(ctx, bus, Math.random() < 0.45 ? LOUD : QUIET);
      }
      timer = setTimeout(loop, rand(2500, 9000));
    };
    timer = setTimeout(loop, 1500);
    window.__hypnoOn = true;
    return () => {
      clearTimeout(timer);
      window.__hypnoOn = false;
      setTimeout(() => { bus.disconnect(); comp.disconnect(); }, 2500);
    };
  }, [on]);
};
