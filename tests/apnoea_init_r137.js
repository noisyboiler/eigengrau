// Round 137 apnoea hooks: analyser on limiter output (pre-mute) and post-mute gain; 20ms sampler of RMS/peak + spectrum during loud frames
(() => {
  const origConnect = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  const an = (ctx, size) => { const a = ctx.createAnalyser(); a.fftSize = size; a.smoothingTimeConstant = 0; return a; };
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      const ctx = this.context;
      if (this instanceof DynamicsCompressorNode && this.threshold.value === -3 && !tapped.has(this)) {
        tapped.add(this); const a = an(ctx, 2048); origConnect.call(this, a); window.__master = a; window.__actx = ctx;
      }
      if (this instanceof GainNode && ctx && dest === ctx.destination && !tapped.has(this)) {
        tapped.add(this); const a = an(ctx, 2048); origConnect.call(this, a); window.__postMute = a;
      }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  window.__oscStarts = 0;
  const os = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...a) { window.__oscStarts++; return os.apply(this, a); };
  const td = (a) => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0, p = 0; for (const v of d) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: 20 * Math.log10(Math.sqrt(s / d.length) || 1e-6), pk: 20 * Math.log10(p || 1e-6) }; };
  window.__start = () => {
    window.__s = []; window.__spec = null; window.__specN = 0; window.__maxPk = -200; window.__maxPost = -200;
    window.__id = setInterval(() => {
      const m = window.__master; if (!m) return;
      const r = td(m); const pm = window.__postMute ? td(window.__postMute) : null;
      window.__maxPk = Math.max(window.__maxPk, r.pk);
      if (pm) window.__maxPost = Math.max(window.__maxPost, pm.pk);
      window.__s.push({ t: window.__actx.currentTime, g: window.__apnoeaGasps || 0, rms: r.rms, pk: r.pk, post: pm && pm.rms });
      if (r.rms > -40) {
        const fd = new Float32Array(m.frequencyBinCount); m.getFloatFrequencyData(fd);
        if (!window.__spec) window.__spec = new Float64Array(fd.length);
        for (let i = 0; i < fd.length; i++) window.__spec[i] += Math.pow(10, fd[i] / 10);
        window.__specN++;
      }
    }, 20);
  };
  window.__stop = () => clearInterval(window.__id);
  window.__stats = () => {
    const s = window.__spec; if (!s) return null;
    const binHz = window.__actx.sampleRate / window.__master.fftSize;
    let tot = 0, band = 0, lo = 0, hi = 0, w = 0, maxRatio = 0, maxAt = 0;
    for (let i = 1; i < s.length; i++) { const f = i * binHz; tot += s[i]; w += s[i] * f; if (f >= 600 && f <= 4000) band += s[i]; if (f < 600) lo += s[i]; if (f > 4000) hi += s[i]; }
    for (let i = 8; i < s.length - 8; i++) { let n = 0; for (let j = i - 8; j <= i + 8; j++) if (Math.abs(j - i) > 1) n += s[j]; n /= 14; const r = s[i] / n; if (r > maxRatio) { maxRatio = r; maxAt = i * binHz; } }
    return { band: band / tot, lo: lo / tot, hi: hi / tot, centroid: w / tot, tonalPeakDb: 10 * Math.log10(maxRatio), tonalAt: maxAt, frames: window.__specN };
  };
})();
