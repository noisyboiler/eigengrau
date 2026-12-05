# Round 280 footsteps: the website's sleepwalking.js footstep, rendered at the site's own level (envelope peak 1;
# the app plays each at volume 0.03-0.08 like the website's gain). Cutoff 260 + 380 * near, three distances x two takes.
import numpy as np, wave, math
SR = 22050
def biquad_lp(x, f, q=0.8):
    w = 2 * math.pi * f / SR; a = math.sin(w) / (2 * q); c = math.cos(w)
    b0, b1, b2, a0, a1, a2 = (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a
    y = np.zeros_like(x); x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1, y2, y1 = x1, v, y1, o; y[i] = o
    return y
rng = np.random.default_rng(280)
for k, near in enumerate([0.3, 0.65, 1.0]):
    for take in range(2):
        n = int(SR * 0.25); lp = 0.0; b = np.zeros(n)
        for i in range(n):
            lp += 0.3 * ((rng.random() * 2 - 1) - lp); b[i] = lp
        y = biquad_lp(b, 260 + 380 * near + rng.uniform(-40, 40))
        t = np.arange(n) / SR
        env = np.where(t < 0.012, 0.0001 * np.power(1 / 0.0001, t / 0.012), np.power(0.0001, np.clip((t - 0.012) / 0.188, 0, 1)))
        y = y * env
        y[-200:] *= np.linspace(1, 0, 200)
        name = f"/app/mobile/assets/sound/step_{k}_{take}.wav"
        with wave.open(name, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
        print(name, f"peak {20 * math.log10(np.abs(y).max()):.1f} dBFS")
