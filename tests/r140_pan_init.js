// Round 140 Train Direction probe: taps every StereoPannerNode output into a channel splitter -> L/R analysers,
// exposes window.__PAN = {node, L, R} and window.__panSamp() returning {pan, lDb, rDb, bal}.
// Also sets __passSpeed=15 and resets to 1 after first pass so exactly one clean pass happens soon.
(() => {
  const origConnect = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  window.__PAN = null;
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      if (this instanceof StereoPannerNode && !tapped.has(this)) {
        tapped.add(this);
        const ctx = this.context;
        const sp = ctx.createChannelSplitter(2);
        const mk = () => { const a = ctx.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; return a; };
        const L = mk(), R = mk();
        origConnect.call(this, sp);
        origConnect.call(sp, L, 0);
        origConnect.call(sp, R, 1);
        window.__PAN = { node: this, L, R, ctx, count: (window.__PAN?.count || 0) + 1 };
      }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  const rms = (a) => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return 20 * Math.log10(Math.sqrt(s / d.length) || 1e-6); };
  window.__panSamp = () => {
    const P = window.__PAN; if (!P) return null;
    const l = rms(P.L), r = rms(P.R);
    return { t: +P.ctx.currentTime.toFixed(1), pan: +P.node.pan.value.toFixed(3), lDb: +l.toFixed(1), rDb: +r.toFixed(1), bal: +(r - l).toFixed(1), passes: window.__trainPasses || 0, state: P.ctx.state };
  };
  window.__passSpeed = 15;
  let n = 0;
  Object.defineProperty(window, "__trainPasses", { configurable: true, get: () => n, set: (v) => { n = v; window.__passSpeed = 1; } });
})();
