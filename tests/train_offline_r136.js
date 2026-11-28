// Round 136 offline render: old (iteration 119 / commit 725c9c8) vs new train graph, same analysis
window.__offline = async (which) => {
  const SR = 48000, DUR = 24;
  const ctx = new OfflineAudioContext(2, SR * DUR, SR);
  const noise = (secs) => { const b = ctx.createBuffer(1, Math.ceil(SR * secs), SR); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } return b; };
  const white = (secs) => { const b = ctx.createBuffer(1, Math.ceil(SR * secs), SR); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const layer = (dest, buf, t, type, freq, q, peak, decay) => { const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + decay + 0.05); };
  const oldC = { busG: 0.8, lp: 520, rg: 0.35, sub: null, hum: 700, hg: 0.08, clack: (d, b, t, p) => layer(d, b, t, "bandpass", 1100 + Math.random() * 300, 1.6, p, 0.07) };
  const newC = { busG: 0.7, lp: 260, rg: 0.45, sub: [80, 0.5], hum: 380, hg: 0.12, clack: (d, b, t, p) => { layer(d, b, t, "lowpass", 150, 0.7, p * 0.8, 0.18); layer(d, b, t, "bandpass", 600 + Math.random() * 200, 1.4, p, 0.09); layer(d, b, t, "bandpass", 1300, 2, p * 0.35, 0.035); } };
  const c = which === "old" ? oldC : newC;
  const merger = ctx.createChannelMerger(2); merger.connect(ctx.destination);
  const bus = ctx.createGain(); bus.gain.setValueAtTime(0, 0); bus.gain.linearRampToValueAtTime(c.busG, 4);
  bus.connect(merger, 0, 0);
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 300; bus.connect(hp); hp.connect(merger, 0, 1);
  const buf = noise(3), hit = white(2);
  const r = ctx.createBufferSource(); r.buffer = buf; r.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = c.lp; const rg = ctx.createGain(); rg.gain.value = c.rg; r.connect(lp).connect(rg).connect(bus);
  if (c.sub) { const sf = ctx.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = c.sub[0]; const sg = ctx.createGain(); sg.gain.value = c.sub[1]; r.connect(sf).connect(sg).connect(bus); }
  const hm = ctx.createBiquadFilter(); hm.type = "bandpass"; hm.frequency.value = c.hum; hm.Q.value = 1.2; const hg = ctx.createGain(); hg.gain.value = c.hg; r.connect(hm).connect(hg).connect(bus);
  r.start(0);
  const starts = []; let next = 0.3; const P = 1.7;
  while (next < DUR - 0.5) { for (const [o, p] of [[0, 1.3], [0.16, 1.05], [P * 0.5, 0.95], [P * 0.5 + 0.16, 0.8]]) { c.clack(bus, hit, next + o, p); starts.push(next + o); } next += P + (Math.random() - 0.5) * 0.06; }
  const out = await ctx.startRendering();
  const full = out.getChannelData(0), hpd = out.getChannelData(1);
  const s0 = Math.floor(4.5 * SR);
  // FFT spectrum (Blackman, 8192)
  const N = 8192, spec = new Float64Array(N / 2); let frames = 0;
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N);
  const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
  for (let st = s0; st + N <= full.length; st += N) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = full[st + i] * win[i]; fft(re, im); for (let k = 0; k < N / 2; k++) spec[k] += re[k] * re[k] + im[k] * im[k]; frames++; }
  const binHz = SR / N; let tot = 0, w = 0, b200 = 0, a1k = 0;
  for (let k = 1; k < N / 2; k++) { const fz = k * binHz; tot += spec[k]; w += spec[k] * fz; if (fz < 200) b200 += spec[k]; if (fz >= 1000) a1k += spec[k]; }
  // levels and contrast in 8192-sample windows (170 ms)
  let pkF = 0, sq = 0, n = 0; const cl = [], non = [];
  for (let i = s0; i < full.length; i++) { pkF = Math.max(pkF, Math.abs(full[i])); sq += hpd[i] * hpd[i]; n++; }
  for (let st = s0; st + N <= full.length; st += N) { let p = 0; for (let i = st; i < st + N; i++) p = Math.max(p, Math.abs(hpd[i])); const t0 = st / SR, t1 = (st + N) / SR; (starts.some((c) => c >= t0 && c < t1) ? cl : non).push(20 * Math.log10(p)); }
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  let hpPk = 0; for (let i = s0; i < hpd.length; i++) hpPk = Math.max(hpPk, Math.abs(hpd[i]));
  return { which, centroid: w / tot, below200: b200 / tot, above1k: a1k / tot, fullPeakDb: 20 * Math.log10(pkF), hpRmsDb: 10 * Math.log10(sq / n), hpPeakDb: 20 * Math.log10(hpPk), clackMed: med(cl), nonMed: med(non), contrast: med(cl) - med(non), nCl: cl.length, nNon: non.length };
};
