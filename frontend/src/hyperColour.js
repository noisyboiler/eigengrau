export const HYPER_STEP_MS = 500;
const step = () => Math.floor(performance.now() / HYPER_STEP_MS);
export const hyperHue = (offset = 0) => (step() * 137 + offset) % 360;
export const hyper = (offset, a, light = 62) => `hsla(${hyperHue(offset)},100%,${light}%,${a})`;
