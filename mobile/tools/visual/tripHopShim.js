// App-side stand-in for the website's tripHop.js inside the visuals WebView (Round 324): the app plays the beat itself
// (assets/sound/beat.m4a, rendered from tripHop.js), so braindance reads the beat's position from the app instead of
// Web Audio. window.__beatClock = { pos: seconds into the loop, at: performance.now() when sent } or null.
export const BEAT_BPM = 70;
export const KICK_STEPS = [0, 7, 10];
// the recording's tempo (36 bars in 3949568 samples at 32 kHz), so its sixteenths line up with the sound
const STEP = 60 / (36 * 240 * 32000 / 3949568) / 4;
export const beatOn = () => !!window.__beatClock;
export const beatSteps = () => {
  const c = window.__beatClock;
  return c ? (c.pos + (performance.now() - c.at) / 1000) / STEP : null;
};
export const startBeat = () => {};
export const stopBeat = () => {};
export const toggleBeat = () => {};
export const useBeatOn = () => false;
