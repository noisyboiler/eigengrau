// Round 139 train hooks: dry = air LP1800 -> post; wet = GainNode after far LP1000 (hits -> convolver -> far -> wet) -> post; cHp = dry clack only
(() => {
  window.__sleepModeScale = 0.003;
  window.__clackStarts = [];
  window.__samples = [];
  window.__fine = [];
  window.__limConns = [];
  const origConnect = AudioNode.prototype.connect;
  const tapped = new WeakSet();
  const wets = new WeakSet();
  const fars = new WeakSet();
  const an = (ctx, size) => { const a = ctx.createAnalyser(); a.fftSize = size; a.smoothingTimeConstant = 0; return a; };
  const hpTo = (ctx, src, a) => { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 300; origConnect.call(src, f); origConnect.call(f, a); };
  const newTrain = (ctx) => {
    const sum = ctx.createGain();
    const T = { ctx, created: ctx.currentTime, sum, full: an(ctx, 8192), hp: an(ctx, 8192), fHp: an(ctx, 1024), dHp: an(ctx, 1024), wHp: an(ctx, 1024), cHp: an(ctx, 1024), wFull: an(ctx, 8192), dFull: an(ctx, 8192) };
    origConnect.call(sum, T.full); hpTo(ctx, sum, T.hp); hpTo(ctx, sum, T.fHp);
    window.__tt = T; window.__ttCount = (window.__ttCount || 0) + 1;
    return T;
  };
  AudioNode.prototype.connect = function (dest, ...rest) {
    try {
      const ctx = this.context;
      if (this instanceof DynamicsCompressorNode && this.threshold.value === -3 && !tapped.has(this)) {
        tapped.add(this); window.__lim = this; const a = an(ctx, 8192); origConnect.call(this, a); window.__master = a; window.__actx = ctx;
      }
      if (this instanceof GainNode && ctx && dest === ctx.destination && !tapped.has(this)) {
        tapped.add(this); const a = an(ctx, 8192); origConnect.call(this, a); window.__postMute = a;
      }
      if (this instanceof ConvolverNode && dest instanceof BiquadFilterNode) fars.add(dest);
      if (this instanceof BiquadFilterNode && fars.has(this) && dest instanceof GainNode) wets.add(dest);
      if (this instanceof GainNode && dest instanceof ConvolverNode && window.__tt && !window.__tt.hits) {
        const T = window.__tt; T.hits = this; const g = ctx.createGain(); g.gain.value = 0.6; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
        origConnect.call(this, g); origConnect.call(g, lp); hpTo(ctx, lp, T.cHp);
      }
      if (dest === window.__lim) {
        window.__limConns.push({ t: ctx.currentTime, type: this.constructor.name, mode: document.querySelector('[data-active="true"]')?.getAttribute("data-testid") || null });
        if (this instanceof BiquadFilterNode && this.type === "lowpass" && Math.abs(this.frequency.value - 1800) < 1) {
          const T = newTrain(ctx); T.air = this; origConnect.call(this, T.sum); hpTo(ctx, this, T.dHp); origConnect.call(this, T.dFull);
        } else if (this instanceof GainNode && wets.has(this) && window.__tt) {
          const T = window.__tt; T.wet = this; origConnect.call(this, T.sum); hpTo(ctx, this, T.wHp); origConnect.call(this, T.wFull);
        }
      }
    } catch (e) {}
    return origConnect.call(this, dest, ...rest);
  };
  const origStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (t, ...r) {
    try { if (this.buffer && Math.abs(this.buffer.duration - 2.0) < 0.01) window.__clackStarts.push(t); } catch (e) {}
    return origStart.call(this, t, ...r);
  };
  const td = (a) => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0, p = 0; for (const v of d) { s += v * v; p = Math.max(p, Math.abs(v)); } return { rms: 20 * Math.log10(Math.sqrt(s / d.length) || 1e-6), pk: 20 * Math.log10(p || 1e-6), ms: s / d.length }; };
  window.__td = td;
  window.__startSampling = () => {
    window.__spec = null; window.__specN = 0; window.__samples = []; window.__fine = [];
    window.__sid = setInterval(() => {
      const T = window.__tt; if (!T) return;
      const t = T.ctx.currentTime;
      const f = td(T.full), h = td(T.hp), w = td(T.wFull), d = td(T.dFull);
      const m = window.__master ? td(window.__master) : null;
      const pm = window.__postMute ? td(window.__postMute) : null;
      window.__samples.push({ t, f, h, w, d, m, pm });
      if (t - T.created > 4.5) {
        const fd = new Float32Array(T.full.frequencyBinCount); T.full.getFloatFrequencyData(fd);
        if (!window.__spec) window.__spec = new Float64Array(fd.length);
        for (let i = 0; i < fd.length; i++) window.__spec[i] += Math.pow(10, fd[i] / 10);
        window.__specN++;
      }
    }, 170);
    window.__fid = setInterval(() => {
      const T = window.__tt; if (!T) return;
      window.__fine.push({ t: T.ctx.currentTime, f: td(T.fHp).ms, d: td(T.dHp).ms, w: td(T.wHp).ms, c: td(T.cHp).ms });
    }, 20);
  };
  window.__stopSampling = () => { clearInterval(window.__sid); clearInterval(window.__fid); };
  window.__specStats = () => {
    const s = window.__spec, T = window.__tt; if (!s) return null;
    const binHz = T.ctx.sampleRate / T.full.fftSize;
    let tot = 0, w = 0, b200 = 0, b80 = 0, a1k = 0;
    for (let i = 1; i < s.length; i++) { const fz = i * binHz; tot += s[i]; w += s[i] * fz; if (fz < 200) b200 += s[i]; if (fz < 80) b80 += s[i]; if (fz >= 1000) a1k += s[i]; }
    return { centroid: w / tot, below200: b200 / tot, below80: b80 / tot, above1k: a1k / tot, frames: window.__specN };
  };
  window.__contrast = (since) => {
    const cs = window.__clackStarts; const out = { clack: [], non: [] };
    for (const s of window.__samples) {
      if (s.t - window.__tt.created < since) continue;
      const hit = cs.some((c) => c > s.t - 8192 / window.__tt.ctx.sampleRate - 0.005 && c <= s.t);
      (hit ? out.clack : out.non).push(s.h.pk);
    }
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
    return { clackMed: med(out.clack), nonMed: med(out.non), nClack: out.clack.length, nNon: out.non.length };
  };
  // epoch-averaged >300 Hz envelope after each pair start (total, dry, wet, dry-clack-only), 50 ms bins, 0-1.2 s
  window.__epoch = (since, nb = 17) => {
    const T = window.__tt; const lat = 1024 / T.ctx.sampleRate;
    const st = [...new Set(window.__clackStarts.map((x) => x.toFixed(4)))].map(Number).sort((a, b) => a - b);
    const pairs = st.filter((x, i) => i === 0 || x - st[i - 1] > 0.3);
    const bins = Array.from({ length: nb }, () => ({ f: 0, d: 0, w: 0, c: 0, n: 0 }));
    for (const s of window.__fine) {
      if (s.t - T.created < since) continue;
      const tc = s.t - lat / 2;
      let p = null; for (const x of pairs) { if (x <= tc) p = x; else break; }
      if (p === null) continue; const off = tc - p; const b = Math.floor(off / 0.05);
      if (b < 0 || b >= nb) continue; bins[b].f += s.f; bins[b].d += s.d; bins[b].w += s.w; bins[b].c += s.c; bins[b].n++;
    }
    const db = (v, n) => n ? +(10 * Math.log10(v / n || 1e-12)).toFixed(1) : null;
    return bins.map((b, i) => ({ ms: i * 50, n: b.n, total: db(b.f, b.n), dry: db(b.d, b.n), wet: db(b.w, b.n), clk: db(b.c, b.n) }));
  };
})();
