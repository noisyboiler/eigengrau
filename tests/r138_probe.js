// Round 138 probe: 20ms sampler of master RMS, >300 Hz RMS, peak, with apnoea phase / rbd / horn counters (needs apnoea_init_r137.js or train_init_r139.js master tap)
(() => {
  window.__p = [];
  window.__pStart = () => {
    window.__p = [];
    window.__pid = setInterval(() => {
      const m = window.__master; if (!m) return;
      const d = new Float32Array(m.fftSize); m.getFloatTimeDomainData(d);
      let s = 0, pk = 0; for (const v of d) { s += v * v; pk = Math.max(pk, Math.abs(v)); }
      const ms = s / d.length;
      const fd = new Float32Array(m.frequencyBinCount); m.getFloatFrequencyData(fd);
      const bin = m.context.sampleRate / m.fftSize; let tot = 0, hi = 0, b600 = 0;
      for (let i = 1; i < fd.length; i++) { const p = Math.pow(10, fd[i] / 10); tot += p; if (i * bin >= 300) hi += p; if (i * bin >= 600 && i * bin <= 900) b600 += p; }
      const fr = tot > 0 ? hi / tot : 0;
      const pm = window.__postMute; let pms = null;
      if (pm) { const e = new Float32Array(pm.fftSize); pm.getFloatTimeDomainData(e); let q = 0; for (const v of e) q += v * v; pms = 10 * Math.log10(q / e.length || 1e-12); }
      window.__p.push({ t: performance.now(), ph: window.__apnoeaPhase, sn: window.__apnoeaSnores || 0, g: window.__apnoeaGasps || 0, j: window.__rbdJolts || 0, th: window.__rbdThuds || 0, hn: window.__trainHorns || 0,
        rms: 10 * Math.log10(ms || 1e-12), hiRms: 10 * Math.log10(ms * fr || 1e-12), f600: tot > 0 ? b600 / tot : 0, pk: 20 * Math.log10(pk || 1e-6), post: pms, tf: document.querySelector('.stage')?.style.transform || '' });
    }, 20);
  };
  window.__pStop = () => clearInterval(window.__pid);
})();
