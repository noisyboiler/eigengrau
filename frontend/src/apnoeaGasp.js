// Sleep Apnoea gasp only, kept fully separate from the snore (apnoeaSounds.js / breathSynth.js).
// One single sudden inhale: a real woman's gasp (CC0 recording, see public/sounds/LICENSES.txt).
import { maybeEcho } from "@/audio";

const rand = (a, b) => a + Math.random() * (b - a);

let gaspBuf = null, gaspLoading = null;
export const loadGasp = (ctx) => {
  gaspLoading = gaspLoading || fetch(`${process.env.PUBLIC_URL}/sounds/gasp-inhale.wav`)
    .then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d)).then((b) => { gaspBuf = b; }).catch(() => { gaspLoading = null; });
};

// fallback if the file hasn't loaded: plain rushing air that swells and stops
const airGasp = (ctx, dest, t, peak) => {
  const sec = rand(1.3, 1.6);
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(1400, t);
  bp.frequency.linearRampToValueAtTime(2600, t + sec);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak * 0.8, t + 0.05);
  g.gain.linearRampToValueAtTime(peak, t + sec * 0.85);
  g.gain.linearRampToValueAtTime(0, t + sec);
  s.connect(bp).connect(g).connect(dest);
  s.start(t);
};

// about 1 in 4 gasps echo (site echo + soft reverb); the rest stay dry
export const gasp = (ctx, bus) => {
  const t = ctx.currentTime + 0.03, peak = window.__gaspPeak || 0.45;
  const before = window.__echoed || 0;
  const dest = maybeEcho(ctx, bus, window.__gaspEchoChance ?? 0.25);
  window.__gaspEchoed = (window.__echoed || 0) > before;
  if (!gaspBuf) { airGasp(ctx, dest, t, peak); window.__gaspSource = "synth"; return; }
  const s = ctx.createBufferSource();
  s.buffer = gaspBuf;
  s.playbackRate.value = rand(0.97, 1.03);
  const g = ctx.createGain();
  g.gain.value = peak;
  s.connect(g).connect(dest);
  s.start(t);
  window.__gaspSource = "recording";
};
