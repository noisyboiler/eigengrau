# Round 353 full-moon shimmer: the website's fullMoonShimmer.js rendered for the app, at the site's own level (bus peak
# about 0.008 against the music's 0.06), as a seamless 120 s loop the app plays at volume 1 (it fades it in over 10 s).
#   five high, soft sines on A (1760, 2217.5, 2637, 3520, 4434 Hz), each detuned -6..+6 cents and panned -0.7..0.7
#   (heard here as the app's mono mix, like the other recordings), through a high-pass at 1200 Hz (Web Audio Q 1)
#   and a gentle 5.5 Hz tremolo (0.75 +- 0.25); each partial swells on its own every 6-14 s (first after 0-5 s):
#   up to rand(0.25, 1) / 5 * 2 with a 1.5-3 s time constant, then back to 0 after 3-6 s with a 2-4 s time constant.
# Frequencies are nudged to whole cycles per loop and the swell schedule repeats every 120 s (taken from the third run of
# the schedule, so the envelopes join smoothly), so the loop has no seam. Generated only, nothing recorded.
#   FFMPEG=<ffmpeg> python3 tools/sound/shimmer.py
import numpy as np, math, os, random, subprocess

FF = os.environ.get("FFMPEG", "ffmpeg")
SR, LOOP = 32000, 120.0
N = int(SR * LOOP)
PARTIALS = [1760, 2217.5, 2637, 3520, 4434]
LEVEL = 0.008
random.seed(353)
rand = lambda a, b: a + random.random() * (b - a)
t = np.arange(N) / SR


def whole(f):  # whole cycles per loop, so the sines join at the seam
    return round(f * LOOP) / LOOP


def hp_gain(f, fc=1200.0, q_db=1.0):  # Web Audio highpass magnitude (Q given in dB)
    q = 10 ** (q_db / 20)
    w = f / fc
    return w * w / math.sqrt((1 - w * w) ** 2 + (w / q) ** 2)


def envelope():
    # setTargetAtTime events for one loop: (time, target, time constant)
    ev, s = [], rand(0, 5)
    while s < LOOP:
        a = rand(0.25, 1) / len(PARTIALS) * 2
        ev.append((s, a, rand(1.5, 3)))
        ev.append((s + rand(3, 6), 0.0, rand(2, 4)))
        s += rand(6, 14)
    # run the same schedule three times and keep the last, so the start continues the end
    full = sorted([(e[0] + k * LOOP, e[1], e[2]) for k in range(3) for e in ev])
    T = np.arange(3 * N) / SR
    g = np.zeros(3 * N)
    v, last, i = 0.0, 0, 0
    for (et, tgt, tc) in full + [(3 * LOOP, None, None)]:
        j = min(3 * N, int(et * SR))
        if j > last and i > 0:
            pt, ptg, ptc = full[i - 1]
            seg = T[last:j] - pt
            g[last:j] = ptg + (v - ptg) * np.exp(-seg / ptc)
            v = g[j - 1]
        last = j
        i += 1
        if tgt is None:
            break
    return g[2 * N:]


y = np.zeros(N)
for f in PARTIALS:
    fr = whole(f * 2 ** (rand(-6, 6) / 1200))
    p = rand(-0.7, 0.7)
    x = (p + 1) * math.pi / 4
    mono = (math.cos(x) + math.sin(x)) / 2
    y += np.sin(2 * math.pi * fr * t) * envelope() * hp_gain(fr) * mono
y *= 0.75 + 0.25 * np.sin(2 * math.pi * 5.5 * t)
y *= LEVEL
out = "/app/mobile/assets/sound/shimmer.m4a"
subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "48k",
                "-movflags", "+faststart", out], input=np.clip(y, -1, 1).astype(np.float32).tobytes(), check=True)
rms = math.sqrt(float(np.mean(y * y)))
print("shimmer", f"peak {float(np.abs(y).max()):.4f}", f"rms {20 * math.log10(rms):.1f} dB", "seam", f"{abs(y[0] - y[-1]):.5f}")
