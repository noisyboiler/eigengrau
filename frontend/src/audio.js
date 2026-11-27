let shared = null;
const group = { nodes: null };
export const audioStop = { on: false };

export const getAudio = () => {
  if (!shared) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createGain();
    const bass = ctx.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = 140;
    bass.gain.value = 0;
    const presence = ctx.createBiquadFilter();
    presence.type = "peaking";
    presence.frequency.value = 3000;
    presence.Q.value = 0.8;
    presence.gain.value = 0;
    const lift = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    out.connect(bass).connect(presence).connect(lift).connect(limiter).connect(ctx.destination);
    group.nodes = { bass, presence, lift };
    const rec = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
    if (rec) out.connect(rec);
    const keepAlive = () => !audioStop.on && ctx.state === "suspended" && ctx.resume().catch(() => {});
    ctx.addEventListener("statechange", keepAlive);
    document.addEventListener("visibilitychange", keepAlive);
    shared = { ctx, out, rec, post: bass };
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

// half of calls: route through echo + soft reverb into dest
export const maybeEcho = (ctx, dest) => {
  if (Math.random() >= 0.5) return dest;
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

// group night: fuller, louder sound into the master limiter
export const setGroupSound = (on) => {
  getAudio();
  const { bass, presence, lift } = group.nodes;
  const t = shared.ctx.currentTime;
  bass.gain.setTargetAtTime(on ? 6 : 0, t, 0.3);
  presence.gain.setTargetAtTime(on ? 2.5 : 0, t, 0.3);
  lift.gain.setTargetAtTime(on ? 1.5 : 1, t, 0.3);
  window.__groupSound = on;
};
