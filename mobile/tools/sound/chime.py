# Round 301 secret-hour chime: the website's secretChime.js bell (523.25 Hz + 1444 + 2826 partials, 20 ms attack, 5 / 2.6 / 1.4 s
# decays, lowpass 1800 Hz, gain 0.05) with a soft, distant echo, rendered at the site's own level for the app to play at volume 1.
import numpy as np, wave, math
SR = 22050
n = int(SR * 6.5); t = np.arange(n) / SR
y = np.zeros(n)
for f, a, d in [(523.25, 1, 5), (1444, 0.35, 2.6), (2826, 0.12, 1.4)]:
    env = np.where(t < 0.02, 0.0001 * np.power(a / 0.0001, t / 0.02), a * np.power(0.0001 / a, np.clip((t - 0.02) / (d - 0.02), 0, 1)))
    env[t > d] = 0
    y += np.sin(2 * math.pi * f * t) * env
# one-pole-pair lowpass ~1800 Hz
k = 1 - math.exp(-2 * math.pi * 1800 / SR)
for _ in range(2):
    o = np.zeros(n); acc = 0.0
    for i in range(n): acc += k * (y[i] - acc); o[i] = acc
    y = o
y *= 0.05
wet = np.zeros(n)
for dly, g in [(0.23, 0.22), (0.37, 0.16), (0.61, 0.1), (0.89, 0.06)]:
    s = int(dly * SR); wet[s:] += y[:n - s] * g
y = y * 0.85 + wet
y[-2000:] *= np.linspace(1, 0, 2000)
with wave.open("/app/mobile/assets/sound/chime.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
print("peak", round(20 * math.log10(np.abs(y).max()), 1), "dBFS")
