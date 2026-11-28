// Round 142 Train Speed probe: logs ctx start times of every 910 Hz ring ping (one per clack) into window.__clk,
// logs pass/horn setTimeout delays (identified by fn source) into window.__to, and train-pass event secs into window.__passEv.
(() => {
  window.__clk = [];
  window.__to = [];
  window.__passEv = [];
  const oStart = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (t, ...r) {
    try { const f = this.frequency.value; if (f > 895 && f < 925) window.__clk.push(+(t ?? this.context.currentTime).toFixed(4)); } catch (e) {}
    return oStart.call(this, t, ...r);
  };
  const st = window.setTimeout;
  window.setTimeout = function (fn, d, ...r) {
    try {
      const s = typeof fn === "function" ? fn.toString() : "";
      const kind = s.includes("train-pass") ? "pass" : s.includes("hornLoop") || s.includes("__hornSpeed") ? "horn" : null;
      if (kind) window.__to.push({ kind, d: Math.round(d), at: Date.now() });
    } catch (e) {}
    return st.call(window, fn, d, ...r);
  };
  window.addEventListener("train-pass", (e) => window.__passEv.push(e.detail.secs));
})();
