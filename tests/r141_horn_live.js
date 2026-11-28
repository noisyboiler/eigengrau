// Round 141 live horn hooks (load after train_init_r139.js): override sleep scale, horn speed; log horn ctx times; 170ms band sampler (300-480 Hz power from T.full)
(() => {
  window.__sleepModeScale = 1;
  window.__hornSpeed = 8;
  window.__hornTimes = [];
  let hn;
  Object.defineProperty(window, "__trainHorns", { configurable: true, get: () => hn, set: (v) => { hn = v; try { window.__hornTimes.push(window.__tt.ctx.currentTime); } catch (e) {} } });
  window.__band = [];
  window.__bandStart = () => {
    window.__band = [];
    window.__bid = setInterval(() => {
      const T = window.__tt; if (!T) return;
      const fd = new Float32Array(T.full.frequencyBinCount); T.full.getFloatFrequencyData(fd);
      const bin = T.ctx.sampleRate / T.full.fftSize; let b = 0;
      for (let i = 1; i < fd.length; i++) { const f = i * bin; if (f >= 300 && f <= 480) b += Math.pow(10, fd[i] / 10); }
      const h = window.__td(T.hp), m = window.__master ? window.__td(window.__master) : null, pm = window.__postMute ? window.__td(window.__postMute) : null;
      const r = window.__lim ? window.__lim.reduction : 0;
      window.__band.push({ t: T.ctx.currentTime, band: 10 * Math.log10(b || 1e-12), hpk: h.pk, hrms: h.rms, mpk: m && m.pk, mrms: m && m.rms, post: pm && pm.rms, red: r });
    }, 170);
  };
  window.__bandAnalyse = () => {
    const T = window.__tt, ht = window.__hornTimes, lat = 8192 / T.ctx.sampleRate;
    const inHorn = (t) => ht.some((h) => t - lat > h + 0.1 && t < h + 0.1 + 4.6 + 0.2);
    const nearHorn = (t) => ht.some((h) => t > h - 0.5 && t < h + 6.5);
    const H = [], B = [];
    for (const s of window.__band) { if (s.t - T.created < 5) continue; if (inHorn(s.t)) H.push(s); else if (!nearHorn(s.t)) B.push(s); }
    const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(1) : null; };
    const pmean = (a) => a.length ? +(10 * Math.log10(a.reduce((x, y) => x + Math.pow(10, y / 10), 0) / a.length)).toFixed(1) : null;
    const mx = (a) => a.length ? +Math.max(...a).toFixed(1) : null;
    return {
      horns: ht.map((h) => +(h - T.created).toFixed(1)), nH: H.length, nB: B.length,
      hornHpPkMed: q(H.map((s) => s.hpk), 0.5), hornHpPkP90: q(H.map((s) => s.hpk), 0.9), bedHpPkMed: q(B.map((s) => s.hpk), 0.5), clackP90: q(B.map((s) => s.hpk), 0.9),
      hornBand: pmean(H.map((s) => s.band)), bedBand: pmean(B.map((s) => s.band)),
      hornHpRms: pmean(H.map((s) => s.hrms)), bedHpRms: pmean(B.map((s) => s.hrms)),
      masterPkAll: mx(window.__band.map((s) => s.mpk)), masterPkHorn: mx(H.map((s) => s.mpk)), masterPkBed: mx(B.map((s) => s.mpk)),
      limRedMinHorn: H.length ? Math.min(...H.map((s) => s.red)) : null, limRedMinAll: Math.min(...window.__band.map((s) => s.red)),
    };
  };
})();
