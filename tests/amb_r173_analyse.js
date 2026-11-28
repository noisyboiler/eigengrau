() => {
  // r173: summarise window.__lg per segment (variation), transitions, gaps, jumps, swell spacing
  const lg = window.__lg.filter((r) => r.on);
  const segs = [];
  for (const r of lg) {
    const last = segs[segs.length - 1];
    if (!last || last.v !== r.v) segs.push({ v: r.v, tr: r.tr, t0: r.t, t1: r.t, rows: [] });
    const s = segs[segs.length - 1]; s.t1 = r.t; s.rows.push(r);
  }
  const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor((b.length - 1) * p)]; };
  const out = segs.map((s) => {
    // steady part: skip first 6 s (blend-in) of each segment
    const st = s.rows.filter((r) => r.t > s.t0 + 6 && r.t > 4);
    const br = st.map((r) => r.br), bp = st.map((r) => r.bp), op = st.map((r) => r.op), orr = st.map((r) => r.or);
    const sws = [...new Set(s.rows.map((r) => r.sw))];
    const d = sws.slice(1).map((x, i) => Math.round((x - sws[i]) * 100) / 100);
    return { v: s.v, tr: s.tr, t0: s.t0, t1: s.t1, n: st.length,
      busRms_med: pct(br, 0.5), busRms_min: Math.min(...br), busRms_max: Math.max(...br), busPeak_max: Math.max(...bp),
      outRms_med: pct(orr, 0.5), outPeak_max: Math.max(...op), swellDeltas: d.join(",") };
  });
  const after = lg.filter((r) => r.t > 4);
  let maxJump = 0, jumpAt = null;
  for (let i = 1; i < after.length; i++) { const j = Math.abs(after[i].br - after[i - 1].br); if (j > maxJump) { maxJump = j; jumpAt = after[i].t; } }
  // transitions: bus rms in the window -2..+8 s around each switch
  const trans = segs.slice(1).map((s) => {
    const w = lg.filter((r) => r.t >= s.t0 - 2 && r.t <= s.t0 + 8);
    return { to: s.v, at: s.t0, minBr: Math.min(...w.map((r) => r.br)), maxBr: Math.max(...w.map((r) => r.br)), maxBp: Math.max(...w.map((r) => r.bp)), maxOp: Math.max(...w.map((r) => r.op)) };
  });
  return { segs: out, trans, minBusRmsAfterFadeIn: Math.min(...after.map((r) => r.br)), maxStepJumpDb: maxJump, jumpAt,
    overallOutPeakMax: Math.max(...lg.map((r) => r.op)), overallLimPeakMax: Math.max(...lg.map((r) => r.lp)), n: lg.length };
}
