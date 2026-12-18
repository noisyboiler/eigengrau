# Round 334: distraction's four noises for the app, one loop each so the app can mix them separately (Round 335 mixer),
# rendered in headless Chromium's OfflineAudioContext from the website's own frontend/src/distractionSounds.js recipe
# (noise buffer: white + brown; nothing recorded) and encoded like the other loops (AAC, 32 kHz mono):
#   d_rain.m4a     rain on a window: hiss (high-pass 900, low-pass 5200) plus small drop taps every 60-260 ms
#   d_cafe.m4a     a soft wordless murmur: noise through three moving vowel-like bands at a talking pace, plus a cup clink
#                  every 9-26 s (first after 5-12 s)
#   d_traffic.m4a  distant traffic: low rumble (low-pass 220), a car swelling past every 9-24 s (first after 3-8 s)
#   d_fan.m4a      fan hum: soft air (band-pass 420) and a low 100 Hz motor tone
#   d_waves.m4a    (Round 347) gentle waves: low surf (brown noise, low-pass 380 opening to 700-1000 Hz) swelling in and drawing
#                  back every 7-12 s, a little foam (band-pass 2400) at each crest
#   d_fire.m4a     (Round 347) a crackling fire: a soft low roar (band-pass 260) with small crackles every 40-380 ms, in
#                  clusters of 3-7 one time in five, and the odd louder pop (6%)
# Each is rendered at twice the website's level (LEVELS x 2 = the mixer's 200%), so the app plays it at
# drift (0.35-1, a new value every 20-40 s) x mix/100 (slider 0-100, 50 = the website's level). LOOP s long, with the
# last 3 s cross-faded into the start so the loop has no seam. Usage:
#   PLAYWRIGHT_BROWSERS_PATH=/pw-browsers FFMPEG=<ffmpeg> [ONLY=waves,fire] python3 tools/sound/distraction.py
import asyncio, base64, math, os, subprocess, wave
import numpy as np
from playwright.async_api import async_playwright

SR, LOOP, XF = 32000, 90, 3
FF = os.environ.get("FFMPEG", "ffmpeg")
SND = "/app/mobile/assets/sound"
LEVELS = {"rain": 0.05, "cafe": 0.16, "traffic": 0.2, "fan": 0.12, "waves": 0.22, "fire": 0.36}
ONLY = [n for n in os.environ.get("ONLY", "").split(",") if n]

JS = r"""
async ([SR, secs, which, level]) => {
  const ctx = new OfflineAudioContext(1, Math.ceil(secs * SR), SR);
  const rand = (a, b) => a + Math.random() * (b - a);
  const len = Math.floor(SR * 6), buf = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let brown = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; brown = (brown + 0.02 * w) / 1.02; d[i] = c === 0 ? w : brown * 3.5; } }
  const loop = (chan) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = rand(0, 2);
    const split = ctx.createChannelSplitter(2), g = ctx.createGain(); s.connect(split); split.connect(g, chan); s.start(0, rand(0, 5)); return g; };
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const L = ctx.createGain(); L.gain.value = level; L.connect(ctx.destination);
  if (which === "rain") {
    loop(0).connect(filt("highpass", 900)).connect(filt("lowpass", 5200)).connect(L);
    for (let t = 0.02; t < secs; t += rand(0.06, 0.26)) {
      const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain();
      g.gain.setValueAtTime(rand(0.4, 1.2), t); g.gain.exponentialRampToValueAtTime(0.001, t + rand(0.02, 0.06));
      s.connect(filt("bandpass", rand(2200, 6000), 3)).connect(g).connect(L); s.start(t, rand(0, 5), 0.08);
    }
  } else if (which === "cafe") {
    const babble = loop(0), voice = ctx.createGain(); voice.gain.value = 0.5;
    [[350, 700], [800, 1300], [1800, 2600]].forEach(([lo, hi]) => {
      const bp = filt("bandpass", (lo + hi) / 2, 4); babble.connect(bp).connect(voice);
      for (let t = 0; t < secs; t += rand(0.09, 0.22)) bp.frequency.setTargetAtTime(rand(lo, hi), t, 0.08);
    });
    voice.connect(filt("lowpass", 3000)).connect(L);
    for (let t = 0; t < secs; t += rand(0.18, 0.42)) voice.gain.setTargetAtTime(rand(0.25, 0.75), t, 0.12);
    for (let t = rand(5, 12); t < secs - 1; t += rand(9, 26)) {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = rand(2400, 3600); const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(rand(0.08, 0.16), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(L); o.start(t); o.stop(t + 0.7);
    }
  } else if (which === "traffic") {
    const lp = filt("lowpass", 220), car = ctx.createGain(); car.gain.value = 0.45;
    loop(1).connect(lp).connect(car).connect(L);
    for (let t = rand(3, 8); t < secs; t += rand(9, 24)) {
      const n = rand(6, 12);
      car.gain.setTargetAtTime(rand(0.8, 1.1), t, n / 4); car.gain.setTargetAtTime(0.4, t + n / 2, n / 4);
      lp.frequency.setTargetAtTime(rand(380, 600), t, n / 4); lp.frequency.setTargetAtTime(220, t + n / 2, n / 4);
    }
  } else if (which === "waves") {
    const surfLp = filt("lowpass", 380), swell = ctx.createGain(); swell.gain.value = 0.15;
    loop(1).connect(surfLp).connect(swell).connect(L);
    const foamG = ctx.createGain(); foamG.gain.value = 0;
    loop(0).connect(filt("bandpass", 2400, 0.6)).connect(foamG).connect(L);
    for (let t = 0; t < secs; ) {
      const len = rand(7, 12), up = len * rand(0.35, 0.45);
      swell.gain.setTargetAtTime(rand(0.7, 1), t, up / 3); swell.gain.setTargetAtTime(0.15, t + up, (len - up) / 3);
      surfLp.frequency.setTargetAtTime(rand(700, 1000), t, up / 3); surfLp.frequency.setTargetAtTime(380, t + up, (len - up) / 3);
      foamG.gain.setTargetAtTime(rand(0.05, 0.09), t + up * 0.8, 0.5); foamG.gain.setTargetAtTime(0, t + up + 0.6, (len - up) / 4);
      t += len;
    }
  } else if (which === "fire") {
    const roarG = ctx.createGain(); roarG.gain.value = 0.35;
    loop(1).connect(filt("bandpass", 260, 0.7)).connect(roarG).connect(L);
    for (let t0 = 0.02; t0 < secs; t0 += rand(0.04, 0.38)) {
      const n = Math.random() < 0.2 ? Math.floor(rand(3, 8)) : 1;
      for (let i = 0; i < n; i++) {
        const t = t0 + i * rand(0.01, 0.06), pop = Math.random() < 0.06;
        const s = ctx.createBufferSource(); s.buffer = buf; const g = ctx.createGain();
        g.gain.setValueAtTime(pop ? rand(1.4, 2) : rand(0.3, 1), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (pop ? rand(0.03, 0.06) : rand(0.004, 0.015)));
        s.connect(filt("bandpass", pop ? rand(700, 1500) : rand(1800, 5000), pop ? 1.5 : 2.5)).connect(g).connect(L); s.start(t, rand(0, 5), 0.08);
      }
    }
  } else {
    loop(1).connect(filt("bandpass", 420, 0.5)).connect(L);
    const m = ctx.createOscillator(); m.frequency.value = 100; const mg = ctx.createGain(); mg.gain.value = 0.05; m.connect(mg).connect(L); m.start();
  }
  const d = (await ctx.startRendering()).getChannelData(0), u8 = new Uint8Array(d.buffer.slice(0));
  let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
}
"""

def save(y, name):
    wav = f"/tmp/{name}.wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-ar", str(SR), f"{SND}/{name}.m4a"], check=True)

db = lambda x: 20 * math.log10(math.sqrt(float(np.mean(x ** 2))) + 1e-12)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(); await pg.goto("about:blank")
        for n, lv in LEVELS.items():
            if ONLY and n not in ONLY: continue
            y = np.frombuffer(base64.b64decode(await pg.evaluate(JS, [SR, LOOP + XF, n, lv * 2])), dtype="<f4").astype(np.float64)
            k, N = LOOP * SR, XF * SR
            r = np.arange(N) / N
            out = y[:k].copy()
            out[:N] = y[:N] * np.sqrt(r) + y[k:k + N] * np.sqrt(1 - r)
            save(out, f"d_{n}")
            print(f"d_{n}: {len(out) / SR:.0f} s, rms {db(out):.1f} dB, peak {20 * math.log10(np.abs(out).max()):.1f} dBFS")
        await b.close()

asyncio.run(main())
