// Round 136 train hooks: tap train bus (GainNode -> Analyser fftSize 2048), limiter output, mute output; log 2.0s white-buffer starts
(() => {
  window.__sleepModeScale = 0.003;
  window.__clackStarts = [];
  window.__samples = [];
  const origConnect = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  const mk = (ctx, src, hp) => {
    const a = ctx.createAnalyser();
    a.fftSize = 8192; a.smoothingTimeConstant = 0;
    if (hp) { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 300; origConnect.call(src, f); origConnect.call(f, a); }
    else origConnect.call(src, a);
    return a;
  };
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      const ctx = this.context;
      if (this instanceof GainNode && dest instanceof AnalyserNode && dest.fftSize === 2048 && !tapped.has(this)) {
        tapped.add(this);
        window.__tb = { full: mk(ctx, this, false), hp: mk(ctx, this, true), ctx, created: ctx.currentTime };
        window.__tbCount = (window.__tbCount || 0) + 1;
      }
      if (this instanceof DynamicsCompressorNode && this.threshold.value === -3 && !tapped.has(this)) {
        tapped.add(this); window.__lim = this; window.__master = mk(ctx, this, false); window.__actx = ctx;
      }
      if (this instanceof GainNode && ctx && dest === ctx.destination && !tapped.has(this)) {
        tapped.add(this); window.__postMute = mk(ctx, this, false);
      }
      if (this instanceof GainNode && dest === window.__lim) window.__limInputs = (window.__limInputs || 0) + 1;
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  const origStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (t, ...r) {
    try { if (this.buffer && Math.abs(this.buffer.duration - 2.0) < 0.01) window.__clackStarts.push(t); } catch (e) {}
    return origStart.call(this, t, ...r);
  };
  const td = (a) => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0, p = 0; for (const v of d) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: 20 * Math.log10(Math.sqrt(s / d.length) || 1e-6), pk: 20 * Math.log10(p || 1e-6) }; };
  window.__startSampling = () => {
    window.__spec = null; window.__specN = 0; window.__samples = [];
    window.__sid = setInterval(() => {
      const tb = window.__tb; if (!tb) return;
      const t = tb.ctx.currentTime;
      const f = td(tb.full), h = td(tb.hp);
      const m = window.__master ? td(window.__master) : null;
      const pm = window.__postMute ? td(window.__postMute) : null;
      window.__samples.push({ t, f, h, m, pm });
      if (t - tb.created > 4.5) {
        const fd = new Float32Array(tb.full.frequencyBinCount); tb.full.getFloatFrequencyData(fd);
        if (!window.__spec) window.__spec = new Float64Array(fd.length);
        for (let i = 0; i < fd.length; i++) window.__spec[i] += Math.pow(10, fd[i] / 10);
        window.__specN++;
      }
    }, 170);
  };
  window.__specStats = () => {
    const s = window.__spec, tb = window.__tb; if (!s) return null;
    const binHz = tb.ctx.sampleRate / tb.full.fftSize;
    let tot = 0, w = 0, b200 = 0, b300 = 0, b80 = 0, a1k = 0;
    for (let i = 1; i < s.length; i++) { const fz = i * binHz; tot += s[i]; w += s[i] * fz; if (fz < 200) b200 += s[i]; if (fz < 300) b300 += s[i]; if (fz < 80) b80 += s[i]; if (fz >= 1000) a1k += s[i]; }
    return { centroid: w / tot, below200: b200 / tot, below300: b300 / tot, below80: b80 / tot, above1k: a1k / tot, frames: window.__specN };
  };
  window.__contrast = (since) => {
    const cs = window.__clackStarts; const out = { clack: [], non: [] };
    for (const s of window.__samples) {
      if (s.t - window.__tb.created < since) continue;
      const hit = cs.some((c) => c > s.t - 8192 / window.__tb.ctx.sampleRate - 0.005 && c <= s.t);
      (hit ? out.clack : out.non).push(s.h.pk);
    }
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
    return { clackMed: med(out.clack), nonMed: med(out.non), nClack: out.clack.length, nNon: out.non.length };
  };
})();
