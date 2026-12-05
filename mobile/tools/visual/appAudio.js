// App-side stand-in for the website's audio.js inside the visuals WebView (Round 280).
// The website's Sleepwalking footstep builds a tiny Web Audio graph; here that graph is only read
// (lowpass, gain peak, pan) and handed to the app, which plays its own pre-rendered footstep natively.
export const audioStop = { on: false };
const post = (m) => {
  const s = JSON.stringify(m);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
  else if (window.parent !== window) window.parent.postMessage(s, "*");
};
let cur = {};
const node = (extra) => ({ connect: (x) => x, ...extra });
const ctx = {
  state: "running", currentTime: 0, sampleRate: 22050,
  createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  createBufferSource: () => { cur = {}; return node({ playbackRate: { value: 1 }, start() { post({ t: "step", ...cur }); }, stop() {} }); },
  createBiquadFilter: () => { const f = { set value(v) { cur.freq = v; }, get value() { return cur.freq; } }; return node({ frequency: f }); },
  createGain: () => node({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime(v) { if (cur.peak == null) cur.peak = v; } } }),
  createStereoPanner: () => { const p = { set value(v) { cur.pan = v; }, get value() { return cur.pan; } }; return node({ pan: p }); },
};
export const getAudio = () => ({ ctx, out: node() });
// the rest of the website's audio.js, unchanged (tree-shaken away unless used)
export { maybeEcho,muteHooks,setMuted } from "/app/frontend/src/audio.js";
