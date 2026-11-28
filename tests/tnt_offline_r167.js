// r167 retest: offline render of hypnoSounds.js tnt() (crack -> raw=out past comp, body +15ms, 4 rumble layers) through EHS comp + master limiter.
// flags: window.__crackOnly, window.__rawDest (crack straight to destination), window.__noComp, window.__off (default 0.5s)
async () => {
  const sr = 44100, SECS = 6.5, OFF = window.__off ?? 0.5; // start 0.5s in: Chrome DynamicsCompressor attenuates the first ~30ms of an offline render (startup artifact)
  const ctx = new OfflineAudioContext(2, sr * SECS, sr);
  const rand = (a, b) => a + Math.random() * (b - a);
  const noiseBuf = (secs, crackle = 0) => { const b = ctx.createBuffer(1, Math.ceil(sr * secs), sr); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = crackle ? (Math.random() < crackle ? Math.random() * 2 - 1 : 0) : Math.random() * 2 - 1; return b; };
  const burst = (dest, { secs, type, freq, q = 0.7, peak, attack = 0.002, sweepTo, delay = 0, crackle = 0 }) => {
    const n = OFF + delay; const s = ctx.createBufferSource(); s.buffer = noiseBuf(secs, crackle);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, n); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, n + secs); f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(peak, n + attack); g.gain.exponentialRampToValueAtTime(0.0001, n + secs);
    s.connect(f).connect(g).connect(dest); s.start(n); s.stop(n + secs + 0.05);
  };
  const roomVerb = (dest) => { const len = Math.ceil(sr * 1.1); const ir = ctx.createBuffer(2, len, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4); } const node = ctx.createConvolver(); node.buffer = ir; node.connect(dest); return node; };
  const voice = (dest, { wet = 0.35, pan = 0 } = {}) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(dest); const w = ctx.createGain(); w.gain.value = wet; p.connect(w).connect(roomVerb(dest)); return p; };
  const render = (dest, secs, fn, delay = 0) => { const b = ctx.createBuffer(1, Math.ceil(sr * secs), sr); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / sr, secs); const s = ctx.createBufferSource(); s.buffer = b; s.connect(dest); s.start(OFF + delay); };
  // master chain
  const out = ctx.createGain(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15;
  out.connect(lim).connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.knee.value = 0; comp.ratio.value = 12; comp.attack.value = 0.001; comp.release.value = 0.1; comp.connect(out);
  // tnt copy (r167 retest: crack -> raw=out past comp, body/sub +15ms, 4 rumble layers)
  const d = window.__noComp ? out : comp, raw = window.__rawDest ? ctx.destination : out, n = OFF;
  const v = voice(d, { wet: 0.6, pan: rand(-0.15, 0.15) });
  burst(voice(raw, { wet: 0.3, pan: 0 }), { secs: 0.14, type: "highpass", freq: 1400, q: 0.5, peak: 0.4, attack: 0.001 });
  const body = ctx.createBiquadFilter(); body.type = "lowpass"; body.frequency.setValueAtTime(2600, n); body.frequency.exponentialRampToValueAtTime(260, n + 1.4); body.connect(v);
  if(!window.__crackOnly) burst(body, { secs: 1.5, type: "lowpass", freq: 1800, q: 0.3, peak: 0.85, attack: 0.004, delay: 0.015 });
  if(!window.__crackOnly) burst(body, { secs: 1.1, type: "bandpass", freq: 420, q: 0.5, peak: 0.45, attack: 0.01, delay: 0.035 });
  let ph = 0;
  if(!window.__crackOnly) render(v, 1.3, (t) => { ph += (2 * Math.PI * (26 + 34 * Math.exp(-t * 4))) / sr; return Math.sin(ph) * 0.9 * Math.exp(-t * 3.2) * Math.min(1, t / 0.004); }, 0.015);
  if(!window.__crackOnly) burst(v, { secs: 2.2, type: "bandpass", freq: 2200, q: 0.8, peak: 0.18, attack: 0.05, delay: 0.35, crackle: 0.015 });
  if(!window.__crackOnly) [0.35, 0.8, 1.4, 2.0].forEach((dl, i) => burst(v, { secs: 3.4 - i * 0.3, type: "lowpass", freq: 200 - i * 35, q: 0.4, peak: 0.34 - i * 0.06, attack: 0.3, delay: dl }));
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  const o0 = Math.floor(OFF*sr); const Lf = L, Rf = R; const L2 = Lf.subarray(o0), R2 = Rf.subarray(o0); const m = new Float32Array(L2.length); for (let i = 0; i < L2.length; i++) m[i] = (L2[i] + R2[i]) / 2;
  let peak = 0, pi = 0; for (let i = 0; i < L2.length; i++) { const a = Math.max(Math.abs(L2[i]), Math.abs(R2[i])); if (a > peak) { peak = a; pi = i; } }
  const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
  // RMS envelope 50ms
  const W = Math.floor(sr * 0.05), env = [];
  for (let i = 0; i + W <= m.length; i += W) { let s = 0; for (let j = 0; j < W; j++) s += m[i + j] ** 2; env.push(db(Math.sqrt(s / W))); }
  const top = Math.max(...env); let tailIdx = 0; env.forEach((e, i) => { if (e > top - 40) tailIdx = i; });
  let tail60 = 0; env.forEach((e, i) => { if (e > -60) tail60 = i; });
  // attack: time from 0 to first sample >= 50% peak
  let atk = 0; for (let i = 0; i < m.length; i++) if (Math.abs(L2[i]) >= peak * 0.5) { atk = i; break; }
  // band energies via simple 1-pole filters on first 2s
  const band = (lo, hi) => { let a = 0, b = 0, e = 0; const al = Math.exp(-2 * Math.PI * hi / sr), ah = Math.exp(-2 * Math.PI * lo / sr); let lpH = 0, lpL = 0; for (let i = 0; i < sr * 2; i++) { lpH = (1 - al) * m[i] + al * lpH; lpL = (1 - ah) * m[i] + ah * lpL; const y = lpH - (lo > 0 ? lpL : 0); e += y * y; } return e; };
  const tot = band(0, 22000);
  const bands = { "<100": band(0, 100), "100-500": band(100, 500), "500-2k": band(500, 2000), ">2k": band(2000, 22000) };
  const pct = {}; for (const k in bands) pct[k] = Math.round((bands[k] / tot) * 1000) / 10;
  // early crack: HF (>2k) energy in first 30ms relative to later
  const pk = (a, b) => { let p = 0; for (let i = Math.floor(a * sr); i < b * sr; i++) p = Math.max(p, Math.abs(m[i])); return db(p).toFixed(1); };
  // HF (>2k) one-pole highpass peak in first 30ms vs 30-300ms
  let hp = 0, prev = 0, hfEarly = 0, hfLate = 0; const ah = Math.exp(-2 * Math.PI * 2000 / sr);
  for (let i = 0; i < sr * 0.3; i++) { const lpv = (1 - ah) * m[i] + ah * prev; prev = lpv; hp = m[i] - lpv; if (i < sr * 0.03) hfEarly = Math.max(hfEarly, Math.abs(hp)); else hfLate = Math.max(hfLate, Math.abs(hp)); }
  const early = { pk0_5ms: pk(0, 0.005), pk0_30ms: pk(0, 0.03), pk30_100ms: pk(0.03, 0.1), pk100_400ms: pk(0.1, 0.4), pk1_2s: pk(1, 2), pk2_3s: pk(2, 3), pk3_4s: pk(3, 4), hfPeakFirst30ms: db(hfEarly).toFixed(1), hfPeak30_300ms: db(hfLate).toFixed(1) };
  const steps=[]; for(let k=0;k<12;k++) steps.push(pk(k*0.005,(k+1)*0.005)); return { steps5ms: steps.join(','), early, peakDb: db(peak).toFixed(2), peakAtMs: Math.round(pi / sr * 1000), halfPeakAtMs: (atk / sr * 1000).toFixed(1), tailMinus40dB_s: ((tailIdx + 1) * 0.05).toFixed(2), tailAboveMinus60dBFS_s: ((tail60 + 1) * 0.05).toFixed(2), envTopDb: top.toFixed(1), env_0_4s_every250ms: env.filter((_, i) => i % 5 === 0).slice(0, 18).map((e) => e.toFixed(0)), bandPct: pct };
}
