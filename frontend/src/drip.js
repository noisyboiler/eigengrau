import { useEffect, useRef, useState } from "react";
import { getAudio } from "@/audio";
import { api } from "@/auth";

// Round 191: drip mode, site-made water drops at the cadence each signed-in visitor chooses
export const SOUNDS = [
  ["tap", "dripping tap"],
  ["gutter", "rain off a gutter"],
  ["cave", "cave drip"],
  ["rain", "light rain drops"],
];
export const DEFAULTS = { sound: "tap", interval: 4, variation: 0.3, volume: 0.6, fade_after: 0 };
const FADE_MIN = 5;
const rand = (a, b) => a + Math.random() * (b - a);

// one drop: a short resonant "plink" whose pitch rises as the bubble closes, with a tiny click
const drop = (ctx, dest, t, f, len, peak) => {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * rand(1.5, 1.9), t + len * 0.6);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + len + 0.02);
  const n = ctx.createBufferSource();
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.01), ctx.sampleRate);
  b.getChannelData(0).forEach((_, i, d) => { d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); });
  n.buffer = b;
  const ng = ctx.createGain();
  ng.gain.value = peak * 0.25;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2500;
  n.connect(hp).connect(ng).connect(dest);
  n.start(t);
};

const PLAY = {
  tap: (ctx, d, t) => drop(ctx, d, t, rand(1100, 1450), 0.12, 0.22),
  gutter: (ctx, d, t) => drop(ctx, d, t, rand(480, 720), 0.2, 0.26),
  cave: (ctx, d, t) => drop(ctx, d, t, rand(700, 980), 0.26, 0.2),
  rain: (ctx, d, t) => { const n = 1 + Math.floor(rand(0, 3)); for (let i = 0; i < n; i++) drop(ctx, d, t + rand(0, 0.25), rand(900, 1900), 0.09, 0.14); },
};

export const useDrip = (on, s, onDone) => {
  const done = useRef(onDone);
  done.current = onDone;
  const live = useRef(s);
  live.current = s;
  useEffect(() => {
    if (!on) return;
    const { ctx, out } = getAudio();
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
    bus.connect(out);
    const vol = ctx.createGain();
    vol.connect(bus);
    // a cave gets its own long, dark echo
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.34;
    const fb = ctx.createGain();
    fb.gain.value = 0.45;
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 1800;
    const wet = ctx.createGain();
    delay.connect(dark).connect(fb).connect(delay);
    dark.connect(wet).connect(bus);
    let timer;
    const next = () => {
      const c = live.current;
      vol.gain.value = c.volume;
      wet.gain.value = c.sound === "cave" ? 0.7 : 0.12;
      if (ctx.state === "running") {
        const t = ctx.currentTime + 0.03;
        PLAY[c.sound](ctx, vol, t);
        PLAY[c.sound](ctx, delay, t);
        window.__drips = (window.__drips || 0) + 1;
        window.__dripAt = performance.now();
      }
      const wait = c.interval * (1 + (Math.random() * 2 - 1) * c.variation * 0.5);
      timer = setTimeout(next, Math.max(0.25, wait) * 1000 * (window.__dripScale || 1));
    };
    timer = setTimeout(next, 400);
    window.__dripOn = true;
    // optional fade-out: the last 5 minutes slowly fade to silence, then drip turns itself off
    const scale = window.__dripScale || 1;
    const after = live.current.fade_after;
    const fades = [];
    if (after) {
      const fadeMs = FADE_MIN * 60000 * scale, endMs = after * 60000 * scale;
      fades.push(setTimeout(() => {
        bus.gain.cancelScheduledValues(ctx.currentTime);
        bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
        bus.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeMs / 1000);
        window.__dripFading = true;
      }, endMs - fadeMs));
      fades.push(setTimeout(() => { window.__dripFading = false; done.current?.(); }, endMs));
    }
    return () => {
      clearTimeout(timer);
      fades.forEach(clearTimeout);
      window.__dripOn = false;
      window.__dripFading = false;
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      setTimeout(() => bus.disconnect(), 3000);
    };
  }, [on, s.fade_after]);
};

// settings live on the signed-in visitor's account; saves are debounced
export const useDripSettings = (user) => {
  const [s, setS] = useState(DEFAULTS);
  const [saved, setSaved] = useState(true);
  const loaded = useRef(false);
  const fromServer = useRef(false);
  useEffect(() => {
    loaded.current = false;
    if (!user) { setS(DEFAULTS); return; }
    api("/drip").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) { fromServer.current = true; setS(d); } loaded.current = true; }).catch(() => {});
  }, [user]);
  useEffect(() => {
    // settings just loaded from the account don't need saving back
    if (fromServer.current) { fromServer.current = false; return; }
    if (!user || !loaded.current) return;
    setSaved(false);
    const t = setTimeout(() => {
      api("/drip", { method: "PUT", body: JSON.stringify(s) }).then((r) => setSaved(r.ok)).catch(() => {});
    }, 600);
    return () => clearTimeout(t);
  }, [s, user]);
  return { s, set: (k, v) => setS((o) => ({ ...o, [k]: v })), saved };
};
