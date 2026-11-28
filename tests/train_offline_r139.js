// Round 140 offline render of CURRENT trainTrack.js: hits -> bus (dry) + hits -> 1.5s convolver (pow 2.5) -> far LP1000 -> wet 7 -> post; bus 0.6, hum 0.08/0.03, rumble depth 0.15 (all overridable via o)
// channels: 0 total, 1 total>300, 2 dry(air)>300, 3 wet>300, 4 wet full, 5 dry clack-only>300 (x0.7 via bus, LP1800)
window.__offline4 = async (DUR = 90, wetGain = 7, o = {}) => {
  const IRL = o.irLen ?? 1.5, IRP = o.irPow ?? 2.5, FAR = o.far ?? 1000, HUM = o.hum ?? 0.08, HD = o.humDepth ?? 0.03, BUS = o.bus ?? 0.6, RD = o.depth ?? 0.15;
  const SR = 48000;
  const ctx = new OfflineAudioContext(6, SR * DUR, SR);
  const noise = (secs) => { const b = ctx.createBuffer(1, Math.ceil(SR * secs), SR); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } return b; };
  const white = (secs) => { const b = ctx.createBuffer(1, Math.ceil(SR * secs), SR); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const layer = (dest, buf, t, type, freq, q, peak, decay) => { const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + decay + 0.05); };
  const clack = (d, b, t, p) => { layer(d, b, t, "lowpass", 150, 0.7, p * 0.8, 0.18); layer(d, b, t, "bandpass", 600 + Math.random() * 200, 1.4, p, 0.09); layer(d, b, t, "bandpass", 1300, 2, p * 0.2, 0.05); };
  const merger = ctx.createChannelMerger(6); merger.connect(ctx.destination);
  const mono = () => { const g = ctx.createGain(); g.channelCount = 1; g.channelCountMode = "explicit"; return g; };
  const hpOf = (src, ch) => { const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 300; hp.channelCount = 1; hp.channelCountMode = "explicit"; src.connect(hp); hp.connect(merger, 0, ch); };
  const bus = ctx.createGain(); bus.gain.setValueAtTime(0, 0); bus.gain.linearRampToValueAtTime(BUS, 4);
  const total = mono();
  const air = ctx.createBiquadFilter(); air.type = "lowpass"; air.frequency.value = 1800; bus.connect(air); air.connect(total);
  const len = Math.ceil(SR * IRL); const ir = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, IRP); }
  const verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = wetGain;
  const hits = ctx.createGain(); hits.connect(bus); const far = ctx.createBiquadFilter(); far.type = "lowpass"; far.frequency.value = FAR; hits.connect(verb).connect(far).connect(wet).connect(total);
  const wm = mono(); wet.connect(wm); wm.connect(merger, 0, 4);
  const cg = ctx.createGain(); cg.gain.value = BUS; const clp = ctx.createBiquadFilter(); clp.type = "lowpass"; clp.frequency.value = 1800; hits.connect(cg).connect(clp); hpOf(clp, 5);
  hpOf(air, 2); hpOf(wet, 3);
  total.connect(merger, 0, 0); hpOf(total, 1);
  const buf = noise(3), hit = white(2);
  const r = ctx.createBufferSource(); r.buffer = buf; r.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 260; const rg = ctx.createGain(); rg.gain.value = 0.45; r.connect(lp).connect(rg).connect(bus);
  const sf = ctx.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 80; const sg = ctx.createGain(); sg.gain.value = 0.5; r.connect(sf).connect(sg).connect(bus);
  const hm = ctx.createBiquadFilter(); hm.type = "bandpass"; hm.frequency.value = 380; hm.Q.value = 1.2; const hg = ctx.createGain(); hg.gain.value = HUM; r.connect(hm).connect(hg).connect(bus);
  const sw = ctx.createOscillator(); sw.frequency.value = 0.025; const d1 = ctx.createGain(); d1.gain.value = RD; const d2 = ctx.createGain(); d2.gain.value = HD; sw.connect(d1).connect(rg.gain); sw.connect(d2).connect(hg.gain); sw.start(0);
  r.start(0);
  const starts = [], pairs = []; let next = 0.3; const P = 1.7;
  while (next < DUR - 0.5) { for (const [o, p] of [[0, 1.15], [0.16, 0.95], [P * 0.5, 0.85], [P * 0.5 + 0.16, 0.7]]) { clack(hits, hit, next + o, p); starts.push(next + o); } pairs.push(next, next + P * 0.5); next += P + (Math.random() - 0.5) * 0.06; }
  const out = await ctx.startRendering();
  const full = out.getChannelData(0), hpd = out.getChannelData(1), dry = out.getChannelData(2), wetd = out.getChannelData(3), wetF = out.getChannelData(4), clk = out.getChannelData(5);
  const s0 = Math.floor(4.5 * SR);
  const N = 8192, spec = new Float64Array(N / 2);
  const win = new Float64Array(N); for (let i = 0; i < N; i++) win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N);
  const fft = (re, im) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } };
  for (let st = s0; st + N <= full.length; st += N) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = full[st + i] * win[i]; fft(re, im); for (let k = 0; k < N / 2; k++) spec[k] += re[k] * re[k] + im[k] * im[k]; }
  const binHz = SR / N; let tot = 0, w = 0, b200 = 0, a1k = 0;
  for (let k = 1; k < N / 2; k++) { const fz = k * binHz; tot += spec[k]; w += spec[k] * fz; if (fz < 200) b200 += spec[k]; if (fz >= 1000) a1k += spec[k]; }
  let pkF = 0, pkW = 0, sq = 0, sqW = 0, sqD = 0, n = 0; const cl = [], non = [];
  for (let i = s0; i < full.length; i++) { pkF = Math.max(pkF, Math.abs(full[i])); pkW = Math.max(pkW, Math.abs(wetF[i])); sq += hpd[i] * hpd[i]; sqW += wetd[i] * wetd[i]; sqD += dry[i] * dry[i]; n++; }
  for (let st = s0; st + N <= full.length; st += N) { let p = 0; for (let i = st; i < st + N; i++) p = Math.max(p, Math.abs(hpd[i])); const t0 = st / SR, t1 = (st + N) / SR; (starts.some((c) => c >= t0 && c < t1) ? cl : non).push(20 * Math.log10(p)); }
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  const blocks = []; const B = 2 * SR;
  for (let st = s0; st + B <= full.length; st += B) { let a = 0, b = 0; for (let i = st; i < st + B; i++) { a += full[i] * full[i]; b += hpd[i] * hpd[i]; } blocks.push({ t: +(st / SR).toFixed(1), full: +(10 * Math.log10(a / B)).toFixed(1), hp: +(10 * Math.log10(b / B)).toFixed(1) }); }
  const mm = (k) => { const v = blocks.map((x) => x[k]); return { min: Math.min(...v), max: Math.max(...v), range: +(Math.max(...v) - Math.min(...v)).toFixed(1) }; };
  const eb = Array.from({ length: 17 }, () => ({ f: 0, d: 0, w: 0, c: 0, n: 0 }));
  for (const p of pairs) { if (p < 4.5 || p > DUR - 1) continue; for (let b = 0; b < 17; b++) { const a0 = Math.floor((p + b * 0.05) * SR), a1 = a0 + Math.floor(0.05 * SR); for (let i = a0; i < a1; i++) { eb[b].f += hpd[i] * hpd[i]; eb[b].d += dry[i] * dry[i]; eb[b].w += wetd[i] * wetd[i]; eb[b].c += clk[i] * clk[i]; eb[b].n++; } } }
  const db = (v, k) => +(10 * Math.log10(v / k)).toFixed(1);
  const epoch = eb.map((b, i) => ({ ms: i * 50, total: db(b.f, b.n), dry: db(b.d, b.n), wet: db(b.w, b.n), clk: db(b.c, b.n) }));
  // wet in the 0.3-0.8 s window (after each pair, before the next one) vs dry-clack peak (first 50 ms bins)
  return { centroid: w / tot, below200: b200 / tot, above1k: a1k / tot, fullPeakDb: 20 * Math.log10(pkF), wetPeakDb: 20 * Math.log10(pkW), hpRmsDb: 10 * Math.log10(sq / n), dryHpRmsDb: 10 * Math.log10(sqD / n), wetHpRmsDb: 10 * Math.log10(sqW / n), contrast: med(cl) - med(non), clackMed: med(cl), nonMed: med(non), swellFull: mm("full"), swellHp: mm("hp"), epoch };
};
