# Round 324: the app's recordings for two website sounds, rendered from the website's own code in headless Chromium's
# OfflineAudioContext and encoded like the other loops (AAC, 32 kHz mono):
#   acid_0..3.m4a  the acid squelch (frontend/src/acidSquelch.js): an original sawtooth through a very resonant low-pass
#                  (Q 16), sixteenths at 128 BPM on a random 16-step A-minor pattern 55-131 Hz (20% octave jumps, 18% rests,
#                  30% accents, 25% slides), filter snapping to 2800 / 1500 Hz and closing to 260 Hz within a sixteenth,
#                  level 0.07 fading in over 0.4 s; 8 s like the rave, then its 0.1 s release. 4 random patterns.
#   alarmbirds.m4a the gentle wakeup alarm's birdsong (frontend/src/morningSounds.js BUILD.chorus with birdSounds.js CALLS):
#                  the first bird after ~6 s, another voice every 9 s up to 10; 120 s, level-matched at its full end to
#                  the Dawn Chorus mode's own loop (chorus.m4a), which the app continues with afterwards.
# usage: PLAYWRIGHT_BROWSERS_PATH=/pw-browsers FFMPEG=<ffmpeg> python3 tools/sound/secret.py
import asyncio, base64, math, os, re, subprocess, wave
import numpy as np
from playwright.async_api import async_playwright

SR = 32000
FF = os.environ.get("FFMPEG", "ffmpeg")
SND = "/app/mobile/assets/sound"
src = open("/app/frontend/src/birdSounds.js").read()
CALLS_JS = src[src.index("const rand"): src.index("// Round 186")].replace("export const CALLS", "const CALLS")

ACID = r"""
async ([SR, secs]) => {
  const ctx = new OfflineAudioContext(1, Math.ceil((secs + 0.8) * SR), SR);
  const BPM = 128, LEVEL = 0.07, NOTES = [55, 65.41, 73.42, 82.41, 98, 110, 130.81];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pat = Array.from({ length: 16 }, () => ({ rest: Math.random() < 0.18, f: NOTES[Math.floor(rand(0, NOTES.length))] * (Math.random() < 0.2 ? 2 : 1), accent: Math.random() < 0.3, slide: Math.random() < 0.25 }));
  const now = 0;
  const o = ctx.createOscillator(); o.type = "sawtooth";
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 16; lp.frequency.value = 300;
  const amp = ctx.createGain(); amp.gain.value = 0;
  const bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, now); bus.gain.linearRampToValueAtTime(LEVEL, now + 0.4);
  o.connect(lp).connect(amp).connect(bus).connect(ctx.destination); o.start(now);
  const step = 60 / BPM / 4;
  for (let next = now + 0.05, i = 0; next < secs; next += step, i++) {
    const n = pat[i % 16];
    if (!n.rest) {
      if (n.slide) o.frequency.linearRampToValueAtTime(n.f, next + step * 0.6); else o.frequency.setValueAtTime(n.f, next);
      lp.frequency.setValueAtTime(n.accent ? 2800 : 1500, next);
      lp.frequency.exponentialRampToValueAtTime(260, next + step * (n.accent ? 0.9 : 0.6));
      amp.gain.setValueAtTime(n.accent ? 1 : 0.7, next);
      amp.gain.setTargetAtTime(n.slide ? 0.6 : 0.05, next + step * 0.5, 0.03);
    } else amp.gain.setTargetAtTime(0, next, 0.02);
  }
  bus.gain.cancelScheduledValues(secs); bus.gain.setTargetAtTime(0, secs, 0.1); o.stop(secs + 0.8);
  const d = (await ctx.startRendering()).getChannelData(0), u8 = new Uint8Array(d.buffer.slice(0));
  let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
}
"""

BIRDS = r"""
async ([SR, secs]) => {
  const ctx = new OfflineAudioContext(1, Math.ceil(secs * SR), SR);
  CALLS_JS
  const bus = ctx.createGain(); bus.connect(ctx.destination);
  const pans = Array.from({ length: 10 }, (_, i) => { const p = ctx.createStereoPanner(); p.pan.value = -0.9 + i * 0.2; p.connect(bus); return p; });
  // the website's sing() timer, run in render time: first look at 1 s; voices n = 0 before 6 s, then +1 every 9 s up to 10
  for (let el = 1000; el < secs * 1000 - 1500;) {
    const n = el < 6000 ? 0 : Math.min(10, Math.floor((el - 6000) / 9000) + 1);
    if (n > 0) { const i = Math.floor(Math.random() * n); CALLS[i % CALLS.length](ctx, pans[i], el / 1000 + 0.05); }
    el += n ? rand(2600, 4200) / n : 1000;
  }
  const d = (await ctx.startRendering()).getChannelData(0), u8 = new Uint8Array(d.buffer.slice(0));
  let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
}
""".replace("CALLS_JS", CALLS_JS)

def save(y, name):
    wav = f"/tmp/{name}.wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-ar", str(SR), f"{SND}/{name}.m4a"], check=True)

def load_m4a(path):
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "/tmp/_ref.wav"], check=True)
    with wave.open("/tmp/_ref.wav") as w: return np.frombuffer(w.readframes(w.getnframes()), dtype="<i2") / 32768.0

db = lambda x: 20 * math.log10(math.sqrt(float(np.mean(x ** 2))) + 1e-12)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(); await pg.goto("about:blank")
        for k in range(4):
            y = np.frombuffer(base64.b64decode(await pg.evaluate(ACID, [SR, 8])), dtype="<f4").astype(np.float64)
            save(y, f"acid_{k}"); print(f"acid_{k}: {len(y) / SR:.2f} s, rms {db(y):.1f} dB, peak {20 * math.log10(np.abs(y).max()):.1f} dBFS")
        y = np.frombuffer(base64.b64decode(await pg.evaluate(BIRDS, [SR, 120])), dtype="<f4").astype(np.float64)
        await b.close()
    ref = load_m4a(f"{SND}/chorus.m4a")
    g = 10 ** ((db(ref) - db(y[90 * SR:118 * SR])) / 20)
    y = y * g
    save(y, "alarmbirds")
    print(f"alarmbirds: gain x{g:.2f} to match chorus.m4a ({db(ref):.1f} dB); first sound at {np.argmax(np.abs(y) > 1e-3) / SR:.1f} s;",
          "10 s windows:", [round(db(y[i:i + 10 * SR]), 1) for i in range(0, 120 * SR, 10 * SR)])

asyncio.run(main())
