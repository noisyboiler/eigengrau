(() => {
  window.__humActive = 0;
  const O = window.OscillatorNode && OscillatorNode.prototype;
  if (!O) return;
  const s = O.start, st = O.stop;
  O.start = function (...a) {
    const f = this.frequency.value;
    if ((Math.abs(f - 110) < 0.5 && this.type === "sine" && this.detune.value === 0) || Math.abs(f - 55.4) < 0.5) { this.__hum = true; window.__humActive++; }
    return s.apply(this, a);
  };
  O.stop = function (...a) { if (this.__hum && !this.__humStopped) { this.__humStopped = true; window.__humActive--; } return st.apply(this, a); };
})();
(() => {
  const A = window.AudioContext;
  if (!A) return;
  window.__ctxs = [];
  window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctxs.push(this); } };
})();
