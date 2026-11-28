(() => {
  // r173: fast ambient rotation + analyser taps on the ambient bus (pre-limiter) and the final output (post mute)
  window.__ambientDelay = 0; window.__ambientVarScale = 0.1; window.__ambientScale = 0.05;
  const orig = AudioNode.prototype.connect;
  window.__busAn = []; window.__outAn = []; window.__limAn = [];
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = orig.call(this, dest, ...rest);
    try {
      if (this instanceof WaveShaperNode && this.curve && this.curve.length === 1024) dest.__dark = true;
      if (this.__dark && dest instanceof GainNode && !dest.__busMarked) {
        dest.__busMarked = true;
        const a = this.context.createAnalyser(); a.fftSize = 2048; orig.call(dest, a); window.__busAn.push(a);
      }
      if (this instanceof DynamicsCompressorNode && !this.__tl) {
        this.__tl = true; const a = this.context.createAnalyser(); a.fftSize = 2048; orig.call(this, a); window.__limAn.push(a);
      }
      if (dest instanceof AudioDestinationNode && !this.__tapped) {
        this.__tapped = true;
        const a = this.context.createAnalyser(); a.fftSize = 2048; orig.call(this, a); window.__outAn.push(a);
      }
    } catch (e) { /* ignore */ }
    return r;
  };
  const meas = (list) => {
    let p = 0, s = 0, n = 0;
    for (const a of list) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); for (const x of b) { p = Math.max(p, Math.abs(x)); s += x * x; n++; } }
    const db = (v) => (v > 0 ? Math.round(20 * Math.log10(v) * 10) / 10 : -200);
    return [db(n ? Math.sqrt(s / n) : 0), db(p)];
  };
  // only the most recent (live) bus counts
  window.__lg = [];
  const t0 = performance.now();
  setInterval(() => {
    if (!window.__outAn.length) return;
    const live = window.__busAn.length ? [window.__busAn[window.__busAn.length - 1]] : [];
    const b = meas(live), o = meas(window.__outAn), l = meas(window.__limAn);
    window.__lg.push({ t: Math.round((performance.now() - t0) / 100) / 10, br: b[0], bp: b[1], lr: l[0], lp: l[1], or: o[0], op: o[1],
      tr: window.__ambientTrack, v: window.__ambientVariation, sw: window.__swellAt, on: !!window.__ambientOn, m: !!window.__muted, ns: window.__ambientVariations || 0 });
  }, 250);
})();
