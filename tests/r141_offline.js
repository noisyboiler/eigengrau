// Round 141 offline renders: (1) RBD thud alone via bus 0.7 -> limiter(-3,0,20,.002,.15); (2) train bed + horn (current trainTrack.js values) via limiter
window.__thudOffline = async (powers = [0.7, 0.8, 0.9, 1.0], u320 = 2.0, u900 = 1.0) => {
  const SR = 48000, res = [];
  for (const power of powers) {
    const ctx = new OfflineAudioContext(2, SR * 1, SR);
    const b = ctx.createBuffer(1, SR * 2, SR); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15;
    const merger = ctx.createChannelMerger(2); merger.connect(ctx.destination);
    const mono = ctx.createGain(); mono.channelCount = 1; mono.channelCountMode = "explicit";
    lim.connect(mono); mono.connect(merger, 0, 0);
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 300; hp.channelCount = 1; hp.channelCountMode = "explicit"; mono.connect(hp); hp.connect(merger, 0, 1);
    const bus = ctx.createGain(); bus.gain.value = 0.7; bus.connect(lim);
    const hit = (t, type, freq, q, peak, decay) => { const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); s.connect(f).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + decay + 0.05); };
    const t = 0.1;
    hit(t, "lowpass", 110, 0.8, 0.9 * power, 0.35);
    hit(t, "bandpass", 320, 1.2, u320 * power, 0.22);
    hit(t + 0.005, "bandpass", 900, 1.5, u900 * power, 0.08);
    const out = await ctx.startRendering();
    const full = out.getChannelData(0), h = out.getChannelData(1);
    let pk = 0, hpk = 0; for (let i = 0; i < full.length; i++) { pk = Math.max(pk, Math.abs(full[i])); hpk = Math.max(hpk, Math.abs(h[i])); }
    const W = Math.round(0.043 * SR); let best = 0;
    for (let st = 0; st + W <= h.length; st += 48) { let s = 0; for (let i = st; i < st + W; i++) s += h[i] * h[i]; best = Math.max(best, s / W); }
    let s200 = 0; const a = Math.floor(0.1 * SR), n = Math.floor(0.2 * SR); for (let i = a; i < a + n; i++) s200 += h[i] * h[i];
    let sf = 0; for (let i = a; i < a + n; i++) sf += full[i] * full[i];
    res.push({ power, fullPeakDb: +(20 * Math.log10(pk)).toFixed(1), hpPeakDb: +(20 * Math.log10(hpk)).toFixed(1), hpMax43msRmsDb: +(10 * Math.log10(best)).toFixed(1), hp200msMeanDb: +(10 * Math.log10(s200 / n)).toFixed(1), full200msRmsDb: +(10 * Math.log10(sf / n)).toFixed(1) });
  }
  return res;
};
