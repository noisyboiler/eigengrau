// Round 137: how loud is the 3.5s normalized convolver send? (impulse gain + clack-only tail vs dry clack)
window.__verbProbe = async () => {
  const SR = 48000, DUR = 6;
  const ctx = new OfflineAudioContext(2, SR * DUR, SR);
  const len = Math.ceil(SR * 3.5); const ir = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  const verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.3;
  const merger = ctx.createChannelMerger(2); merger.connect(ctx.destination);
  const air = ctx.createBiquadFilter(); air.type = "lowpass"; air.frequency.value = 1800;
  const dryMono = ctx.createGain(); dryMono.channelCount = 1; dryMono.channelCountMode = "explicit";
  const wetMono = ctx.createGain(); wetMono.channelCount = 1; wetMono.channelCountMode = "explicit";
  air.connect(dryMono).connect(merger, 0, 0); air.connect(verb).connect(wet).connect(wetMono).connect(merger, 0, 1);
  const hit = ctx.createBuffer(1, SR * 2, SR); const hd = hit.getChannelData(0); for (let i = 0; i < hd.length; i++) hd[i] = Math.random() * 2 - 1;
  const layer = (t, type, freq, q, peak, decay) => { const s = ctx.createBufferSource(); s.buffer = hit; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); s.connect(f).connect(g).connect(air); s.start(t, Math.random()); s.stop(t + decay + 0.05); };
  const bg = 0.7; const clack = (t, p) => { p *= bg; layer(t, "lowpass", 150, 0.7, p * 0.8, 0.18); layer(t, "bandpass", 700, 1.4, p, 0.09); layer(t, "bandpass", 1300, 2, p * 0.2, 0.05); };
  clack(0.5, 1.3); clack(0.66, 1.05);
  const out = await ctx.startRendering();
  const d = out.getChannelData(0), w = out.getChannelData(1);
  const win = (x, a, b) => { let s = 0, p = 0; const i0 = Math.floor(a * SR), i1 = Math.floor(b * SR); for (let i = i0; i < i1; i++) { s += x[i] * x[i]; p = Math.max(p, Math.abs(x[i])); } return { rms: +(10 * Math.log10(s / (i1 - i0) || 1e-12)).toFixed(1), pk: +(20 * Math.log10(p || 1e-6)).toFixed(1) }; };
  const res = { dryClack: win(d, 0.5, 0.85), wetDuringClack: win(w, 0.5, 0.85), dryAfter: win(d, 0.85, 1.5), wet_0p3_to_1s_after: win(w, 0.8, 1.5), wet_1_to_2s_after: win(w, 1.5, 2.5) };
  // impulse response gain of the normalized convolver (energy of output for a unit impulse)
  const c2 = new OfflineAudioContext(1, SR * 4, SR); const ir2 = c2.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const dd = ir2.getChannelData(c); dd.set(ir.getChannelData(c)); }
  const v2 = c2.createConvolver(); v2.buffer = ir2; const imp = c2.createBuffer(1, 1, SR); imp.getChannelData(0)[0] = 1; const src = c2.createBufferSource(); src.buffer = imp; src.connect(v2).connect(c2.destination); src.start(0);
  const o2 = await c2.startRendering(); const x = o2.getChannelData(0); let e = 0; for (const v of x) e += v * v;
  res.normalizedIrEnergyDb = +(10 * Math.log10(e)).toFixed(1);
  return res;
};
