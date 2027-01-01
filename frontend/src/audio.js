let shared = null;
export const audioStop = { on: false };

const VOL_KEY = "eigengrau-volume";
export const loadVolume = () => { const v = Number(sessionStorage.getItem(VOL_KEY) ?? 1); return v >= 0 && v <= 1 ? v : 1; };
export const setVolume = (v) => {
  sessionStorage.setItem(VOL_KEY, String(v));
  const { ctx, vol } = getAudio();
  vol.gain.cancelScheduledValues(ctx.currentTime);
  vol.gain.setTargetAtTime(v * v, ctx.currentTime, 0.08);
};

export const getAudio = () => {
  if (!shared) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    const mute = ctx.createGain();
    // Round 333: the story book volume slider, separate from pause effects and noise
    const vol = ctx.createGain();
    vol.gain.value = loadVolume() ** 2;
    // Round 357: an instant mute at the very end, separate from pause (slow fade) and the volume slider
    const hush = ctx.createGain();
    hush.gain.value = window.__hushed ? 0 : 1;
    out.connect(limiter).connect(mute).connect(vol).connect(hush).connect(ctx.destination);
    const rec = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
    if (rec) out.connect(rec);
    const keepAlive = () => !audioStop.on && ctx.state === "suspended" && ctx.resume().catch(() => {});
    ctx.addEventListener("statechange", keepAlive);
    document.addEventListener("visibilitychange", keepAlive);
    shared = { ctx, out, rec, post: limiter, mute, vol, hush };
  }
  if (!audioStop.on && shared.ctx.state === "suspended") shared.ctx.resume().catch(() => {});
  return shared;
};

const softRooms = new WeakMap();
const softRoom = (ctx) => {
  if (softRooms.has(ctx)) return softRooms.get(ctx);
  const len = Math.ceil(ctx.sampleRate * 2.4);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += 0.25 * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - i / len, 2.5); }
  }
  softRooms.set(ctx, ir);
  return ir;
};

// a share of calls (half by default): route through echo + soft reverb into dest
export const maybeEcho = (ctx, dest, chance = 0.5) => {
  if (Math.random() >= chance) return dest;
  const input = ctx.createGain();
  input.connect(dest);
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.28 + Math.random() * 0.14;
  const fb = ctx.createGain();
  fb.gain.value = 0.35;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2200;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.35;
  input.connect(delay).connect(tone).connect(fb).connect(delay);
  tone.connect(echoOut).connect(dest);
  const verb = ctx.createConvolver();
  verb.buffer = softRoom(ctx);
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.3;
  input.connect(verb).connect(verbOut).connect(dest);
  setTimeout(() => [input, delay, fb, tone, echoOut, verb, verbOut].forEach((n) => n.disconnect()), 7000);
  window.__echoed = (window.__echoed || 0) + 1;
  return input;
};


// silence all site sound at the very end of the chain; visuals keep running
export const muteHooks = new Set();
export const setMuted = (on) => {
  const { ctx, mute } = getAudio();
  // Round 255: wait / M fade slowly, like a held breath (about 4 seconds to silence or back)
  mute.gain.cancelScheduledValues(ctx.currentTime);
  mute.gain.setValueAtTime(mute.gain.value, ctx.currentTime);
  mute.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 1.1);
  window.__muted = on;
  muteHooks.forEach((f) => f(on));
};

// Round 357: "mute" silences all Eigengrau sound at once (about 30 ms, so no click); the wakeup alarm has its own audio and keeps ringing
export const setHushed = (on) => {
  window.__hushed = on;
  if (!shared) return;
  const { ctx, hush } = shared;
  hush.gain.cancelScheduledValues(ctx.currentTime);
  hush.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.01);
};
