// source-filter voice model: glottal pulses + breath noise through vocal-tract formant resonances
// p(x) gives, for x in 0..1 across the sound: { f0, voice, noise, formants: [[freq, bandwidth, gain], ...], amp }
export const renderVoice = (sr, dur, p, seed = Math.random()) => {
  const n = Math.ceil(sr * dur);
  const out = new Float32Array(n);
  let rnd = Math.floor(seed * 2147483646) + 1;
  const rand = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647 * 2 - 1; };
  let p0 = 0, p1 = 0, p2 = 0;
  const K = 8;
  const fa0 = new Float64Array(K), fb1 = new Float64Array(K), fb2 = new Float64Array(K), fg = new Float64Array(K), y1 = new Float64Array(K), y2 = new Float64Array(K);
  let cur = null, nf = 0, phase = 0, period = 0.01, prevG = 0, shim = 1, turb = 0, hpx = 0, hpy = 0, hpa = 0.99;
  for (let i = 0; i < n; i++) {
    if ((i & 63) === 0) {
      cur = p(i / n);
      nf = Math.min(K, cur.formants.length);
      for (let k = 0; k < nf; k++) {
        const [f, bw, gain] = cur.formants[k];
        const r = Math.exp(-Math.PI * bw / sr), w = 2 * Math.PI * f / sr;
        // unity gain at each resonance, so higher formants aren't buried by spectral tilt
        fa0[k] = 2 * (1 - r) * Math.sin(w); fb1[k] = 2 * r * Math.cos(w); fb2[k] = -r * r; fg[k] = gain;
      }
      hpa = Math.exp(-2 * Math.PI * (cur.hp || 70) / sr);
    }
    phase += 1 / sr;
    if (phase >= period) { phase -= period; period = (1 / Math.max(20, cur.f0)) * (1 + rand() * (cur.jitter || 0.02)); shim = 1 + rand() * (cur.shimmer || 0.1); }
    const ph = phase / period;
    const g = ph < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.4) : ph < 0.56 ? Math.cos(Math.PI * (ph - 0.4) / 0.32) : 0;
    // glottal flow derivative: bipolar like a real voice source, no DC
    const dg = (g - prevG) * sr / Math.max(60, cur.f0) * 0.08;
    prevG = g;
    const w = rand();
    p0 = 0.99765 * p0 + w * 0.099046; p1 = 0.963 * p1 + w * 0.2965164; p2 = 0.57 * p2 + w * 1.0526913;
    const pink = (p0 + p1 + p2 + w * 0.1848) * 0.2;
    // breath is stronger while the folds are open, with slow ragged turbulence
    turb += (rand() - turb) * 0.0015;
    const x = cur.voice * shim * dg + cur.noise * pink * (0.7 + 0.3 * g) * (1 + (cur.rough || 0) * turb * 6);
    let y = 0;
    for (let k = 0; k < nf; k++) {
      const v = fa0[k] * x + fb1[k] * y1[k] + fb2[k] * y2[k];
      y2[k] = y1[k]; y1[k] = v;
      y += v * fg[k];
    }
    // high-pass removes rumble and drift before normalising
    hpy = hpa * (hpy + y - hpx); hpx = y;
    out[i] = hpy * cur.amp;
  }
  let pk = 0;
  for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(out[i]));
  if (pk > 0) for (let i = 0; i < n; i++) out[i] /= pk;
  return out;
};

const lerp = (a, b, x) => a + (b - a) * x;
const smooth = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

// a soft woman's snore: light soft-palate flutter through the nose on the way in, then a quiet breath out through the mouth
export const snoreParams = (inSec, outSec, flutter, depth = 1) => {
  const total = inSec + outSec, split = inSec / total;
  return (x) => {
    if (x < split) {
      const u = x / split;
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 1.3);
      return { f0: flutter * (1 + 0.12 * Math.sin(u * 7 + depth)), jitter: 0.14, shimmer: 0.35, rough: 0.5,
        voice: 0.5 * depth * smooth(u * 2.5), noise: 0.75, amp: env, hp: 80,
        formants: [[180, 70, 0.35], [300, 90, 1], [1000, 170, 0.6], [2400, 260, 0.2], [3300, 380, 0.07]] };
    }
    const u = (x - split) / (1 - split);
    return { f0: 100, voice: 0, noise: 1, rough: 0.35, hp: 80, amp: 0.3 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 1.6),
      formants: [[480, 170, 1], [1350, 250, 0.38], [2550, 330, 0.12]] };
  };
};

// one single huge desperate inhale: a strained creak in the throat, then air dragged in through an open mouth,
// the voice catching on it and rising in pitch as the lungs fill, cut off sharply at the top of the breath
export const gaspParams = (sec) => {
  const catchEnd = 0.17 / sec;
  return (x) => {
    if (x < catchEnd) {
      const u = x / catchEnd;
      return { f0: 160 + 80 * u, jitter: 0.12, shimmer: 0.2, rough: 0.2, voice: 0.6, noise: 0.5, hp: 140, amp: 0.45 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.1)),
        formants: [[560, 110, 1], [1200, 150, 0.55], [2700, 240, 0.22]] };
    }
    const u = (x - catchEnd) / (1 - catchEnd);
    // shaky as the chest heaves the air in
    const env = smooth(u / 0.1) * lerp(0.65, 1, smooth(u / 0.85)) * (1 + 0.12 * Math.sin(u * sec * 2 * Math.PI * 7)) * (u > 0.95 ? smooth((1 - u) / 0.05) : 1);
    return { f0: lerp(340, 480, smooth(u)) * (1 + 0.015 * Math.sin(u * 40)), jitter: 0.03, shimmer: 0.08, rough: 0.2,
      voice: lerp(0.12, 0.42, smooth(u * 1.2)), noise: 1, amp: env, hp: 140,
      // vowel formants plus wide air-turbulence bands that open up as the air rushes in harder
      formants: [[lerp(650, 900, smooth(u)), 160, 0.7], [lerp(1250, 1450, u), 200, 0.55], [lerp(2800, 3000, u), 300, 0.32], [3900, 500, 0.12],
        [lerp(1800, 2600, u), 1600, lerp(0.6, 0.9, smooth(u))], [4200, 2200, lerp(0.3, 0.4, smooth(u))]] };
  };
};
