// Offline render: R154 snore (old) vs R154+4dB snore (new); R154 gulp+gulp+pant gasp (old) vs R156 single huge inhale (new). Evaluated inside the page.
async () => {
  const rand = (a, b) => a + Math.random() * (b - a);
  const breath = (ctx, secs) => {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
    const d = b.getChannelData(0); let lp = 0;
    for (let i = 0; i < d.length; i++) { lp += 0.6 * ((Math.random() * 2 - 1) - lp); d[i] = lp; }
    return b;
  };
  const layer = (ctx, dest, buf, t0, { type, from, to, q, env }) => {
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    const end = env[env.length - 1][0];
    f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + end);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    env.forEach(([tt, v]) => g.gain.linearRampToValueAtTime(v, t0 + tt));
    s.connect(f).connect(g).connect(dest); s.start(t0, Math.random() * 0.5); s.stop(t0 + end + 0.05);
  };
  const snoreOld = (ctx, dest, buf, t) => {
    const rattle = ctx.createGain(); rattle.connect(dest);
    const rate = rand(42, 54);
    const curve = Float32Array.from({ length: 160 }, (_, i) => 0.62 + 0.38 * Math.abs(Math.sin((i / 159) * 1.2 * rate * Math.PI)));
    rattle.gain.setValueCurveAtTime(curve, t, 1.2);
    layer(ctx, rattle, buf, t, { type: "bandpass", from: 480, to: 620, q: 2.2, env: [[0.45, 0.07], [0.95, 0.06], [1.2, 0]] });
    layer(ctx, rattle, buf, t, { type: "bandpass", from: 1150, to: 1400, q: 2.5, env: [[0.45, 0.025], [0.95, 0.02], [1.2, 0]] });
    layer(ctx, dest, buf, t + 1.4, { type: "bandpass", from: 1100, to: 650, q: 0.8, env: [[0.35, 0.025], [1.0, 0.015], [1.4, 0]] });
  };
  const snoreNew = (ctx, dest, buf, t) => {
    const rattle = ctx.createGain(); rattle.connect(dest);
    const rate = rand(42, 54);
    const curve = Float32Array.from({ length: 160 }, (_, i) => 0.62 + 0.38 * Math.abs(Math.sin((i / 159) * 1.2 * rate * Math.PI)));
    rattle.gain.setValueCurveAtTime(curve, t, 1.2);
    layer(ctx, rattle, buf, t, { type: "bandpass", from: 480, to: 620, q: 2.2, env: [[0.45, 0.11], [0.95, 0.095], [1.2, 0]] });
    layer(ctx, rattle, buf, t, { type: "bandpass", from: 1150, to: 1400, q: 2.5, env: [[0.45, 0.04], [0.95, 0.032], [1.2, 0]] });
    layer(ctx, dest, buf, t + 1.4, { type: "bandpass", from: 1100, to: 650, q: 0.8, env: [[0.35, 0.04], [1.0, 0.024], [1.4, 0]] });
  };
  const gaspOld = (ctx, dest, buf, t) => {
    const snort = ctx.createGain(); snort.connect(dest);
    const rate = rand(34, 44);
    const curve = Float32Array.from({ length: 48 }, (_, i) => 0.5 + 0.5 * Math.sin((i / 47) * 0.16 * rate * Math.PI * 2));
    snort.gain.setValueCurveAtTime(curve, t, 0.16);
    layer(ctx, snort, buf, t, { type: "lowpass", from: 520, to: 340, q: 2, env: [[0.015, 0.45], [0.1, 0.3], [0.15, 0]] });
    const i0 = t + 0.07; const len = rand(0.26, 0.36);
    layer(ctx, dest, buf, i0, { type: "bandpass", from: 1100, to: 3200, q: 1.2, env: [[0.025, 0.6], [len * 0.75, 0.5], [len, 0]] });
    layer(ctx, dest, buf, i0, { type: "bandpass", from: 3000, to: 4800, q: 2.5, env: [[0.03, 0.2], [len * 0.75, 0.16], [len, 0]] });
    const i1 = i0 + len + rand(0.05, 0.1); const l1 = rand(0.2, 0.28);
    layer(ctx, dest, buf, i1, { type: "bandpass", from: 1500, to: 3600, q: 1.3, env: [[0.02, 0.5], [l1 * 0.7, 0.42], [l1, 0]] });
    layer(ctx, dest, buf, i1, { type: "bandpass", from: 3400, to: 5000, q: 2.5, env: [[0.025, 0.16], [l1 * 0.7, 0.12], [l1, 0]] });
    let p = i1 + l1 + rand(0.15, 0.25);
    for (let k = 0; k < 3; k++) {
      const ol = rand(0.28, 0.4), il = rand(0.18, 0.26);
      layer(ctx, dest, buf, p, { type: "bandpass", from: 1500, to: 700, q: 0.9, env: [[0.04, 0.2 - k * 0.04], [ol * 0.5, 0.12 - k * 0.025], [ol, 0]] });
      p += ol + 0.06;
      if (k < 2) layer(ctx, dest, buf, p, { type: "bandpass", from: 1200, to: 2600, q: 1.1, env: [[0.03, 0.18 - k * 0.04], [il * 0.7, 0.12 - k * 0.03], [il, 0]] });
      p += il + 0.08;
    }
    return { i0, len, i1, l1, end: p };
  };
  const gaspNew = (ctx, dest, buf, t) => {
    const snort = ctx.createGain(); snort.connect(dest);
    const rate = rand(34, 44);
    const curve = Float32Array.from({ length: 48 }, (_, i) => 0.5 + 0.5 * Math.sin((i / 47) * 0.16 * rate * Math.PI * 2));
    snort.gain.setValueCurveAtTime(curve, t, 0.16);
    layer(ctx, snort, buf, t, { type: "lowpass", from: 520, to: 340, q: 2, env: [[0.015, 0.45], [0.1, 0.3], [0.15, 0]] });
    const i0 = t + 0.07; const len = rand(1.1, 1.4);
    layer(ctx, dest, buf, i0, { type: "bandpass", from: 800, to: 3400, q: 1.1, env: [[0.03, 0.5], [len * 0.55, 0.62], [len * 0.92, 0.66], [len, 0]] });
    layer(ctx, dest, buf, i0, { type: "bandpass", from: 2600, to: 5200, q: 2.4, env: [[0.04, 0.12], [len * 0.55, 0.2], [len * 0.92, 0.24], [len, 0]] });
    layer(ctx, dest, buf, i0, { type: "lowpass", from: 500, to: 900, q: 1.5, env: [[0.03, 0.18], [len * 0.6, 0.14], [len, 0]] });
    return { i0, len };
  };
  const SR = 44100;
  const render = async (fn, secs, laptop) => {
    const ctx = new OfflineAudioContext(1, SR * secs, SR);
    const buf = breath(ctx, 3);
    const bus = ctx.createGain(); bus.gain.value = 0.7;
    let node = bus;
    if (laptop) { const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 300; hp.Q.value = 0.7; bus.connect(hp); node = hp; }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15;
    node.connect(lim).connect(ctx.destination);
    const info = fn(ctx, bus, buf, 0.05);
    const out = await ctx.startRendering();
    return { d: out.getChannelData(0), info };
  };
  const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
  const stats = (d) => {
    let pk = 0, ss = 0, n = 0; const win = 1024; let maxWinRms = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; ss += d[i] * d[i]; }
    for (let i = 0; i + win < d.length; i += win) { let s = 0; for (let j = 0; j < win; j++) s += d[i + j] ** 2; const r = Math.sqrt(s / win); if (r > maxWinRms) maxWinRms = r; if (r > 1e-4) n++; }
    return { peak: pk, rms: Math.sqrt(ss / d.length), maxWinRms, activeSec: n * win / SR };
  };
  // spectral centroid via DFT on 2048 frames (Goertzel-free radix-2 FFT)
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len; for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); const ur = re[i + k], ui = im[i + k]; const vr = re[i + k + len / 2] * c - im[i + k + len / 2] * s, vi = re[i + k + len / 2] * s + im[i + k + len / 2] * c; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; } }
  };
  const centroid = (d, t0, t1) => {
    const N = 2048; let num = 0, den = 0;
    for (let s = Math.floor(t0 * SR); s + N < Math.floor(t1 * SR); s += N) {
      const re = new Float64Array(N), im = new Float64Array(N);
      for (let i = 0; i < N; i++) re[i] = d[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
      fft(re, im);
      for (let k = 1; k < N / 2; k++) { const m = re[k] ** 2 + im[k] ** 2; num += m * k * SR / N; den += m; }
    }
    return num / den;
  };
  // envelope: 5ms windows rms
  const env = (d) => { const w = Math.floor(SR * 0.005); const e = []; for (let i = 0; i + w < d.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += d[i + j] ** 2; e.push(Math.sqrt(s / w)); } return e; };
  const res = { snoreOld: [], snoreNew: [], gaspOld: [], gaspNew: [] };
  const R = 8;
  for (let r = 0; r < R; r++) {
    for (const [k, fn] of [["snoreOld", snoreOld], ["snoreNew", snoreNew]]) {
      const a = await render(fn, 3.2, false); const l = await render(fn, 3.2, true);
      const s = stats(a.d), sl = stats(l.d);
      res[k].push({ peak: s.peak, rms: s.rms, maxWin: s.maxWinRms, lapRms: sl.rms, lapMaxWin: sl.maxWinRms, cent: centroid(a.d, 0.05, 1.3) });
    }
    for (const [k, fn] of [["gaspOld", gaspOld], ["gaspNew", gaspNew]]) {
      const a = await render(fn, 4.5, false); const s = stats(a.d);
      const e = env(a.d); const i0w = Math.floor(a.info.i0 / 0.005);
      // inhale attack: time from inhale start to 90% of inhale-window peak (within first 0.2s)
      let mx = 0; for (let i = i0w; i < i0w + 40; i++) mx = Math.max(mx, e[i] || 0);
      let att = 0; for (let i = i0w; i < i0w + 40; i++) if (e[i] >= 0.9 * mx) { att = (i - i0w) * 5; break; }
      // tail end: last window above -60dB
      let last = 0; e.forEach((v, i) => { if (v > 1e-3) last = i; });
      const sm = []; for (let i = 0; i + 10 <= e.length; i++) { let q = 0; for (let j = 0; j < 10; j++) q += e[i + j]; sm.push(q / 10); }
      const smax = Math.max(...sm); let first = sm.findIndex((v) => v > 0.1 * smax); let lastA = 0; sm.forEach((v, i) => { if (v > 0.1 * smax) lastA = i; });
      let onsets = 0, armed = true, dipped = false;
      for (let i = first; i <= lastA; i++) { if (armed && sm[i] > 0.5 * smax) { onsets++; armed = false; } if (!armed && sm[i] < 0.25 * smax) { armed = true; dipped = true; } }
      const L = a.info.len, I = a.info.i0;
      const c1 = centroid(a.d, I + 0.03, I + L / 3), c2 = centroid(a.d, I + L / 3, I + 2 * L / 3), c3 = centroid(a.d, I + 2 * L / 3, I + L);
      res[k].push({ onsets, burstSec: (lastA - first + 10) * 0.005, c1, c2, c3, peak: s.peak, peakDb: db(s.peak), rms: s.rms, attackMs: att, inhaleLen: a.info.len, secondGulp: a.info.l1 || null, endSec: last * 0.005, cent: centroid(a.d, a.info.i0, a.info.i0 + a.info.len) });
    }
  }
  const avg = (arr, f) => arr.reduce((s, x) => s + x[f], 0) / arr.length;
  const mx = (arr, f) => Math.max(...arr.map((x) => x[f]));
  const out = {};
  for (const k of Object.keys(res)) { out[k] = {}; for (const f of Object.keys(res[k][0])) out[k][f] = { avg: avg(res[k], f), max: mx(res[k], f) }; }
  out.snorePeakDeltaDb = db(out.snoreNew.peak.avg) - db(out.snoreOld.peak.avg);
  out.snoreRmsDeltaDb = db(out.snoreNew.rms.avg) - db(out.snoreOld.rms.avg);
  out.snoreLaptopRmsDeltaDb = db(out.snoreNew.lapRms.avg) - db(out.snoreOld.lapRms.avg);
  out.snoreNewMaxWinDbfs = db(out.snoreNew.maxWin.avg);
  out.snoreNewLapMaxWinDbfs = db(out.snoreNew.lapMaxWin.avg);
  out.snoreOldLapMaxWinDbfs = db(out.snoreOld.lapMaxWin.avg);
  return out;
}
