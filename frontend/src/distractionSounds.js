import { useEffect } from "react";
import { getAudio, audioStop } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);

const noiseBuffer = (ctx, secs = 6) => {
  const len = Math.floor(ctx.sampleRate * secs);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let brown = 0;
    for (let i = 0; i < len; i++) {
      const wht = Math.random() * 2 - 1;
      brown = (brown + 0.02 * wht) / 1.02;
      // channel 0 white, channel 1 brown
      d[i] = c === 0 ? wht : brown * 3.5;
    }
  }
  return b;
};

const loop = (ctx, buf, chan) => {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = rand(0, 2);
  const split = ctx.createChannelSplitter(2);
  const g = ctx.createGain();
  s.connect(split);
  split.connect(g, chan);
  s.start(ctx.currentTime, rand(0, 5));
  return { src: s, node: g };
};

const filt = (ctx, type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

// Round 334: four generated layers (nothing recorded); each layer's level drifts slowly so the mix keeps shifting
export const LEVELS = { rain: 0.05, cafe: 0.16, traffic: 0.2, fan: 0.12, waves: 0.22, fire: 0.36 };
export const NOISES = ["rain", "cafe", "traffic", "fan", "waves", "fire"];

// Round 335: the visitor's mix (slider 0-100, 50 = the original level, 100 = twice) and the 30 minute sleep fade
const MIX_KEY = "eigengrau-distraction-mix", FADE_KEY = "eigengrau-distraction-fade";
export const FADE_MS = 30 * 60000;
const readMix = () => {
  const base = { rain: 50, cafe: 50, traffic: 50, fan: 50, waves: 50, fire: 50 };
  try { return { ...base, ...JSON.parse(sessionStorage.getItem(MIX_KEY) || "{}") }; } catch (e) { return base; }
};
export const store = { mix: readMix(), fade: sessionStorage.getItem(FADE_KEY) !== "off", startedAt: 0, subs: new Set(), apply: null, tick: null };
const emit = () => store.subs.forEach((f) => f());
export const setMix = (n, v) => {
  store.mix = { ...store.mix, [n]: v };
  sessionStorage.setItem(MIX_KEY, JSON.stringify(store.mix));
  store.apply?.(n, 0.25);
  emit();
};
export const setFade = (on) => {
  store.fade = on;
  sessionStorage.setItem(FADE_KEY, on ? "on" : "off");
  if (on && store.startedAt) store.startedAt = Date.now();
  store.tick?.();
  emit();
};
export const fadeMs = () => FADE_MS * (window.__distractionFadeScale || 1);

export const useDistraction = (on) => {
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const buf = noiseBuffer(ctx);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
    const fadeG = ctx.createGain();
    bus.connect(fadeG).connect(out);
    const srcs = [];
    const timers = [];
    let silent = false;
    const drifted = { rain: 0.7, cafe: 0.7, traffic: 0.7, fan: 0.7, waves: 0.7, fire: 0.7 };
    const layer = (name) => { const g = ctx.createGain(); g.gain.value = LEVELS[name] * 0.7 * store.mix[name] / 50; g.connect(bus); return g; };
    const L = Object.fromEntries(NOISES.map((n) => [n, layer(n)]));

    // rain on a window: soft hiss plus small drops tapping the glass
    const hiss = loop(ctx, buf, 0); srcs.push(hiss.src);
    hiss.node.connect(filt(ctx, "highpass", 900)).connect(filt(ctx, "lowpass", 5200)).connect(L.rain);
    const drop = () => {
      if (!audioStop.on && !silent && ctx.state === "running") {
        const t = ctx.currentTime + 0.02;
        const s = ctx.createBufferSource(); s.buffer = buf;
        const g = ctx.createGain();
        g.gain.setValueAtTime(rand(0.4, 1.2), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + rand(0.02, 0.06));
        s.connect(filt(ctx, "bandpass", rand(2200, 6000), 3)).connect(g).connect(L.rain);
        s.start(t, rand(0, 5), 0.08);
      }
      timers.push(setTimeout(drop, rand(60, 260)));
    };
    drop();

    // café murmur: noise through moving vowel-like bands, rising and falling at a talking pace
    const babble = loop(ctx, buf, 0); srcs.push(babble.src);
    const voice = ctx.createGain(); voice.gain.value = 0.5;
    [[350, 700], [800, 1300], [1800, 2600]].forEach(([lo, hi]) => {
      const bp = filt(ctx, "bandpass", (lo + hi) / 2, 4);
      babble.node.connect(bp).connect(voice);
      const move = () => { bp.frequency.setTargetAtTime(rand(lo, hi), ctx.currentTime, 0.08); timers.push(setTimeout(move, rand(90, 220))); };
      move();
    });
    voice.connect(filt(ctx, "lowpass", 3000)).connect(L.cafe);
    const talk = () => { voice.gain.setTargetAtTime(rand(0.25, 0.75), ctx.currentTime, 0.12); timers.push(setTimeout(talk, rand(180, 420))); };
    talk();
    const clink = () => {
      if (!audioStop.on && !silent && ctx.state === "running") {
        const t = ctx.currentTime + 0.02;
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = rand(2400, 3600);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(rand(0.08, 0.16), t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        o.connect(g).connect(L.cafe); o.start(t); o.stop(t + 0.7);
      }
      timers.push(setTimeout(clink, rand(9000, 26000)));
    };
    timers.push(setTimeout(clink, rand(5000, 12000)));

    // distant traffic: a low rumble, with a car swelling past now and then
    const road = loop(ctx, buf, 1); srcs.push(road.src);
    const roadLp = filt(ctx, "lowpass", 220);
    const car = ctx.createGain(); car.gain.value = 0.45;
    road.node.connect(roadLp).connect(car).connect(L.traffic);
    const pass = () => {
      const t = ctx.currentTime, len = rand(6, 12);
      car.gain.setTargetAtTime(rand(0.8, 1.1), t, len / 4);
      car.gain.setTargetAtTime(0.4, t + len / 2, len / 4);
      roadLp.frequency.setTargetAtTime(rand(380, 600), t, len / 4);
      roadLp.frequency.setTargetAtTime(220, t + len / 2, len / 4);
      timers.push(setTimeout(pass, rand(9000, 24000)));
    };
    timers.push(setTimeout(pass, rand(3000, 8000)));

    // fan hum: steady soft air with a low motor tone
    const air = loop(ctx, buf, 1); srcs.push(air.src);
    air.node.connect(filt(ctx, "bandpass", 420, 0.5)).connect(L.fan);
    const motor = ctx.createOscillator(); motor.frequency.value = 100;
    const mg = ctx.createGain(); mg.gain.value = 0.05;
    motor.connect(mg).connect(L.fan); motor.start(); srcs.push(motor);

    // Round 347: gentle waves: low surf swelling in and drawing back every 7 to 12 seconds, a little foam at each crest
    const surf = loop(ctx, buf, 1); srcs.push(surf.src);
    const surfLp = filt(ctx, "lowpass", 380);
    const swell = ctx.createGain(); swell.gain.value = 0.15;
    surf.node.connect(surfLp).connect(swell).connect(L.waves);
    const foam = loop(ctx, buf, 0); srcs.push(foam.src);
    const foamG = ctx.createGain(); foamG.gain.value = 0;
    foam.node.connect(filt(ctx, "bandpass", 2400, 0.6)).connect(foamG).connect(L.waves);
    const wave = () => {
      const t = ctx.currentTime, len = rand(7, 12), up = len * rand(0.35, 0.45);
      swell.gain.setTargetAtTime(rand(0.7, 1), t, up / 3);
      swell.gain.setTargetAtTime(0.15, t + up, (len - up) / 3);
      surfLp.frequency.setTargetAtTime(rand(700, 1000), t, up / 3);
      surfLp.frequency.setTargetAtTime(380, t + up, (len - up) / 3);
      foamG.gain.setTargetAtTime(rand(0.05, 0.09), t + up * 0.8, 0.5);
      foamG.gain.setTargetAtTime(0, t + up + 0.6, (len - up) / 4);
      timers.push(setTimeout(wave, len * 1000));
    };
    wave();

    // Round 347: a crackling fire: a soft low roar with small crackles in clusters and the odd louder pop
    const roar = loop(ctx, buf, 1); srcs.push(roar.src);
    const roarG = ctx.createGain(); roarG.gain.value = 0.35;
    roar.node.connect(filt(ctx, "bandpass", 260, 0.7)).connect(roarG).connect(L.fire);
    const crackle = () => {
      if (!audioStop.on && !silent && ctx.state === "running") {
        const n = Math.random() < 0.2 ? Math.floor(rand(3, 8)) : 1;
        for (let i = 0; i < n; i++) {
          const t = ctx.currentTime + 0.02 + i * rand(0.01, 0.06);
          const pop = Math.random() < 0.06;
          const s = ctx.createBufferSource(); s.buffer = buf;
          const g = ctx.createGain();
          g.gain.setValueAtTime(pop ? rand(1.4, 2) : rand(0.3, 1), t);
          g.gain.exponentialRampToValueAtTime(0.001, t + (pop ? rand(0.03, 0.06) : rand(0.004, 0.015)));
          s.connect(filt(ctx, "bandpass", pop ? rand(700, 1500) : rand(1800, 5000), pop ? 1.5 : 2.5)).connect(g).connect(L.fire);
          s.start(t, rand(0, 5), 0.08);
        }
      }
      timers.push(setTimeout(crackle, rand(40, 380)));
    };
    crackle();

    store.apply = (n, tc) => L[n].gain.setTargetAtTime(LEVELS[n] * drifted[n] * store.mix[n] / 50, ctx.currentTime, tc);
    // the mix shifts: each layer drifts to a new level over 20 to 40 seconds
    const drift = () => {
      NOISES.forEach((n) => { drifted[n] = rand(0.35, 1); store.apply(n, rand(7, 13)); });
      timers.push(setTimeout(drift, rand(20000, 40000)));
    };
    drift();

    // whichever is quieter wins: the countdown already turns down everything, so this only adds what more is needed
    store.startedAt = Date.now();
    store.tick = () => {
      const p = Math.min(1, (Date.now() - store.startedAt) / fadeMs());
      const fd = store.fade ? (1 - p) ** 2 : 1;
      silent = fd === 0;
      const c = out.gain.value;
      const g = Math.min(1, fd / Math.max(c, 1e-4));
      fadeG.gain.setTargetAtTime(g, ctx.currentTime, 0.6);
      window.__distractionFade = { fd, c, g };
    };
    store.tick();
    const fadeId = setInterval(store.tick, 1000);
    window.__distraction = L;
    emit();

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(fadeId);
      store.apply = null; store.tick = null; store.startedAt = 0;
      emit();
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.8);
      window.__distraction = null;
      setTimeout(() => { srcs.forEach((s) => { try { s.stop(); } catch (e) { /* already stopped */ } }); bus.disconnect(); }, 5000);
    };
  }, [on]);
};
