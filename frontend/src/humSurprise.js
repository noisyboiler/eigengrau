export const humFlags = { quiet: false };
const CYCLE = 45;
const SINK = 40;
const CHORDS = [[880, 1108.7, 1318.5, 1760], [783.99, 987.77, 1174.66, 1567.98], [698.46, 880, 1046.5, 1396.91]];

const chime = (ctx, dest, at) => {
  const notes = CHORDS[Math.floor(Math.random() * CHORDS.length)];
  notes.forEach((f, i) => {
    const t = at + i * 0.18;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 3.1);
  });
};

export const runSinkingHum = (ctx, voices, dest) => {
  let timer, surprise;
  const cycle = () => {
    const t0 = ctx.currentTime + 0.05;
    voices.forEach(({ o, f }) => {
      o.frequency.cancelScheduledValues(t0);
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 0.5, t0 + SINK);
      o.frequency.setValueAtTime(f * 0.5, t0 + SINK + 0.4);
      o.frequency.exponentialRampToValueAtTime(f, t0 + SINK + 1.2);
    });
    window.__humCycleStart = performance.now();
    surprise = setTimeout(() => {
      if (humFlags.quiet) return;
      chime(ctx, dest, ctx.currentTime + 0.02);
      window.__humSurprises = (window.__humSurprises || 0) + 1;
    }, (t0 + SINK - ctx.currentTime) * 1000);
    timer = setTimeout(cycle, (t0 + CYCLE - ctx.currentTime) * 1000);
  };
  const start = () => {
    if (ctx.state === "running") cycle();
    else timer = setTimeout(start, 500);
  };
  start();
  return () => { clearTimeout(timer); clearTimeout(surprise); };
};
