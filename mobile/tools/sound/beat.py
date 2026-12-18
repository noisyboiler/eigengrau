# Round 320: the secret "beats" loop for the app, rendered from the website's own tripHop.js synth (same voices, levels,
# swing, delay and tone filter) in headless Chromium's OfflineAudioContext, then made seamless (the tail past the loop end is
# folded back onto its start) and encoded to AAC like the other loops (32 kHz mono).
#   new: 70 BPM (was 78, ~10% slower), kick and bassline at 0.6x (40% quieter, -4.4 dB); snare, hats, pad, crackle, delay unchanged
# Round 322: + the website's quiet AFX / braindance-style rumble (gain 0.06): saw + square (8-14 cents lower) an octave below the
#   bar's root, 120 Hz low-pass (Q 1.5) wobbling +-55 Hz at 0.9-1.8 Hz, 12-cent drift at 0.23 Hz, 0.4 s rise / 0.5 s fade per bar,
#   28% chance of a 1/32 stutter down to 15-40% on each of the bar's other sixteenths. RUMBLE=0 renders without it.
# Round 338/343: + the website's low swarming beat (SWARM 0.05 total peak): four quiet voices (sine x1, triangle x1, sine x2,
#   sine x1.5 at half level) around the bar's root, each detuned +-18 cents and drifting, each pulsing on its own random
#   off-beat sixteenths (30% each, never the kick's 1, 8 and 11), low-passed at 150 Hz (Q 0.9), 0.3 s rise / fade per bar.
#   The website also pans each voice slowly; the app's loop is mono, so the pans are left out (they only move it left/right).
#   SWARM=0 renders without it.
#   ONLY=rumble|bass|swarm renders just that voice (for measuring levels; never written to the app)
#   loop: 36 bars (a whole number of the 4-bar A-F-C-G progression, so the seam keeps the chord order)
# usage: python3 tools/sound/beat.py [bpm] [low] [bars] [out.m4a]
# needs: playwright + chromium, and an ffmpeg (imageio-ffmpeg's bundled binary works: FFMPEG=/path/to/ffmpeg)
import asyncio, base64, math, os, subprocess, sys, wave
import numpy as np
from playwright.async_api import async_playwright

BPM = float(sys.argv[1]) if len(sys.argv) > 1 else 70
LOW = float(sys.argv[2]) if len(sys.argv) > 2 else 0.6
BARS = int(sys.argv[3]) if len(sys.argv) > 3 else 36
OUT = sys.argv[4] if len(sys.argv) > 4 else "/app/mobile/assets/sound/beat.m4a"
SR = 32000
# the loop is snapped to a whole number of 1024-sample AAC frames (like the old 120 s file), so the encoder adds no end padding
# and the loop has no gap; for 36 bars that moves 70 BPM by a hair (70.003)
BPM = BARS * 240 * SR / (round(BARS * 240 / BPM * SR / 1024) * 1024)
GAIN = float(os.environ.get("BEAT_GAIN", "1"))
RUMBLE = float(os.environ.get("RUMBLE", "0.06"))
SWARM = float(os.environ.get("SWARM", "0.05"))
ONLY = os.environ.get("ONLY", "")  # level match to the old file (see the report in commit_log.md)

JS = r"""
async ([BPM, LOW, BARS, SR, RUMBLE, ONLY, SWARM]) => {
  const on = (v) => !ONLY || ONLY === v;
  const loop = BARS * 4 * 60 / BPM, TAIL = 3;
  const ctx = new OfflineAudioContext(1, Math.ceil((loop + TAIL) * SR), SR);
  const rand = (a, b) => a + Math.random() * (b - a);
  const noiseBuf = (secs) => { const b = ctx.createBuffer(1, Math.ceil(SR * secs), SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const MAX = 0.55;
  const bus = ctx.createGain(); bus.gain.value = MAX;
  const tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 5200;
  bus.connect(tone).connect(ctx.destination);
  const drums = ctx.createGain(); drums.gain.value = 0.9; drums.connect(bus);
  const music = ctx.createGain(); music.gain.value = 0.8; music.connect(bus);
  const verb = ctx.createDelay(1); verb.delayTime.value = 0.23;
  const fb = ctx.createGain(); fb.gain.value = 0.35;
  const vf = ctx.createBiquadFilter(); vf.type = "lowpass"; vf.frequency.value = 2200;
  verb.connect(vf).connect(fb).connect(verb); vf.connect(bus);
  const noise = noiseBuf(2);
  const crackle = ctx.createBufferSource();
  const cb = ctx.createBuffer(1, SR * 3, SR), cd = cb.getChannelData(0);
  for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.0009 ? rand(-0.7, 0.7) : (Math.random() * 2 - 1) * 0.012;
  crackle.buffer = cb; crackle.loop = true;
  const cg = ctx.createGain(); cg.gain.value = ONLY ? 0 : 0.2; crackle.connect(cg).connect(bus); crackle.start(0);
  const kick = (t) => { const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * LOW, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(drums); o.start(t); o.stop(t + 0.75); };
  const snare = (t) => { const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1700; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    s.connect(f).connect(g); g.connect(drums); g.connect(verb); s.start(t, rand(0, 1)); s.stop(t + 0.35);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 185;
    og.gain.setValueAtTime(0.25, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(og).connect(drums); o.start(t); o.stop(t + 0.15); };
  const hat = (t, v) => { const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 9500;
    const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(f).connect(lp).connect(g).connect(drums); s.start(t, rand(0, 1)); s.stop(t + 0.08); };
  const ROOTS = [55, 43.65, 65.41, 49];
  const bass = (t, f, len) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = "sine"; o2.type = "triangle"; o.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 4;
    lp.type = "lowpass"; lp.frequency.value = 260;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.45 * LOW, t + 0.06); g.gain.setTargetAtTime(0.0001, t + len * 0.8, 0.12);
    o.connect(g); o2.connect(lp).connect(g); g.connect(music); o.start(t); o2.start(t); o.stop(t + len + 0.5); o2.stop(t + len + 0.5); };
  const pad = (t, f, len) => { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + len * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
    lp.connect(g).connect(music);
    [1, 1.5, 2.4, 3].forEach((m, i) => { const o = ctx.createOscillator(); o.type = "sawtooth";
      o.frequency.value = f * 4 * m * (i === 2 ? 1 / 1.2 : 1); o.detune.value = rand(-9, 9); o.connect(lp); o.start(t); o.stop(t + len + 0.8); }); };
  const rumble = (t, f, len, step) => {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), gate = ctx.createGain();
    o.type = "sawtooth"; o2.type = "square";
    o.frequency.value = f / 2; o2.frequency.value = f / 2; o2.detune.value = rand(-14, -8);
    lp.type = "lowpass"; lp.frequency.value = 120; lp.Q.value = 1.5;
    const wob = ctx.createOscillator(), wobAmt = ctx.createGain();
    wob.frequency.value = rand(0.9, 1.8); wobAmt.gain.value = 55; wob.connect(wobAmt).connect(lp.frequency);
    const drift = ctx.createOscillator(), driftAmt = ctx.createGain();
    drift.frequency.value = 0.23; driftAmt.gain.value = 12; drift.connect(driftAmt); driftAmt.connect(o.detune); driftAmt.connect(o2.detune);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(RUMBLE, t + 0.4);
    g.gain.setValueAtTime(RUMBLE, t + len - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.2);
    gate.gain.setValueAtTime(1, t);
    for (let i = 1; i < 16; i++) if (Math.random() < 0.28) { const at = t + i * step; gate.gain.setValueAtTime(rand(0.15, 0.4), at); gate.gain.setValueAtTime(1, at + step / 2); }
    o.connect(lp); o2.connect(lp); lp.connect(g).connect(gate).connect(music);
    [o, o2, wob, drift].forEach((n) => { n.start(t); n.stop(t + len + 0.3); });
  };
  const swarm = (t, f, len, step) => {
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 150; lp.Q.value = 0.9;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(1, t + 0.3);
    sg.gain.setValueAtTime(1, t + len - 0.3); sg.gain.linearRampToValueAtTime(0.0001, t + len + 0.2);
    lp.connect(sg).connect(music);
    const voices = [[1, "sine"], [1, "triangle"], [2, "sine"], [1.5, "sine"]];
    voices.forEach(([m, type], vi) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f * m;
      o.detune.setValueAtTime(rand(-18, 18), t); o.detune.linearRampToValueAtTime(rand(-18, 18), t + len);
      const peak = (SWARM / voices.length) * 1.6 * (vi === 3 ? 0.5 : 1);
      g.gain.setValueAtTime(0.0001, t);
      for (let i = 0; i < 16; i++) {
        if (i === 0 || i === 7 || i === 10) continue;
        if (Math.random() < 0.3) {
          const at = t + i * step + rand(0, step * 0.15);
          g.gain.setTargetAtTime(peak * rand(0.5, 1), at, 0.02);
          g.gain.setTargetAtTime(0.0001, at + step * rand(0.6, 1.6), 0.07);
        }
      }
      o.connect(g).connect(lp); o.start(t); o.stop(t + len + 0.4);
    });
  };
  const beat = 60 / BPM, step = beat / 4;
  for (let n = 0; n < BARS * 16; n++) {
    const t = n * step, i = n % 16, bar = Math.floor(n / 16), swing = i % 2 ? step * 0.12 : 0;
    if (on("") && (i === 0 || i === 7 || i === 10)) kick(t);
    if (on("") && (i === 4 || i === 12)) snare(t + step * 0.05);
    const hatHit = i % 2 === 0 || Math.random() < 0.25;
    if (on("") && hatHit) hat(t + swing, i % 4 === 2 ? 0.12 : 0.06);
    if (i === 0) {
      if (on("bass")) bass(t, ROOTS[bar % 4], beat * 2.5);
      if (on("")) pad(t, ROOTS[bar % 4], beat * 4);
      if (on("rumble") && RUMBLE > 0) rumble(t, ROOTS[bar % 4], beat * 4, step);
      if (on("swarm") && SWARM > 0) swarm(t, ROOTS[bar % 4], beat * 4, step);
    }
    if (i === 11 && on("bass")) bass(t, ROOTS[bar % 4] * (bar % 2 ? 1.5 : 1.19), beat * 1);
  }
  const buf = await ctx.startRendering();
  const d = buf.getChannelData(0), u8 = new Uint8Array(d.buffer.slice(0));
  let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return [btoa(s), loop];
}
"""

async def render():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto("about:blank")
        data, loop = await pg.evaluate(JS, [BPM, LOW, BARS, SR, RUMBLE, ONLY, SWARM])
        await b.close()
    return np.frombuffer(base64.b64decode(data), dtype="<f4").astype(np.float64), loop

y, loop = asyncio.run(render())
n = int(round(loop * SR))
assert n % 1024 == 0, n
seam = y[:n].copy()
seam[: len(y) - n] += y[n:]  # the ringing past the end lands on the start, so the loop joins without a gap
seam *= GAIN
rms = math.sqrt(float(np.mean(seam ** 2)))
print(f"bpm {BPM} low {LOW} bars {BARS} loop {loop:.3f} s, peak {20 * math.log10(np.abs(seam).max()):.1f} dBFS, rms {20 * math.log10(rms):.1f} dBFS")
wav = "/tmp/beat_render.wav"
with wave.open(wav, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(seam, -1, 1) * 32767).astype("<i2").tobytes())
if OUT.endswith(".m4a") and not ONLY:
    ff = os.environ.get("FFMPEG", "ffmpeg")
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", wav, "-c:a", "aac", "-b:a", "48k", "-ac", "1", "-ar", str(SR), OUT], check=True)
    print("wrote", OUT)
