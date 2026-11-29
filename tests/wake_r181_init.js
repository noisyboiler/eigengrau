(() => {
  // r181: track every AudioContext and tap whatever connects to its destination
  window.__ctxs = [];
  const C = window.AudioContext;
  window.AudioContext = function (...a) { const c = new C(...a); window.__ctxs.push(c); c.__taps = []; return c; };
  window.AudioContext.prototype = C.prototype;
  window.webkitAudioContext = window.AudioContext;
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = orig.call(this, dest, ...rest);
    try {
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const a = this.context.createAnalyser(); a.fftSize = 2048; orig.call(this, a);
        (this.context.__taps = this.context.__taps || []).push(a);
      }
    } catch (e) { /* ignore */ }
    return r;
  };
  window.__meas = (ctx) => {
    let p = 0, s = 0, n = 0;
    for (const a of ctx.__taps || []) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); for (const x of b) { p = Math.max(p, Math.abs(x)); s += x * x; n++; } }
    const db = (v) => (v > 0 ? Math.round(20 * Math.log10(v) * 10) / 10 : -200);
    return [db(n ? Math.sqrt(s / n) : 0), db(p)];
  };
  // sample the latest non-main context every 250ms
  window.__wl = [];
  setInterval(() => {
    const cs = window.__ctxs;
    if (cs.length < 2) return;
    const w = cs[cs.length - 1];
    if (w.state === "closed") return;
    const [r, p] = window.__meas(w);
    window.__wl.push({ t: Math.round(w.currentTime * 10) / 10, r, p, st: w.state, m: !!window.__muted });
  }, 250);
})();
