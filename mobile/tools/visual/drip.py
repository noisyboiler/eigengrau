import numpy as np, subprocess, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 32000
OUT = "/app/mobile/assets/sound"
import os; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
rand = lambda a, b: a + rng.random() * (b - a)


def drop(buf, t0, f, ln, peak):
    n = int((ln + 0.02) * SR); i0 = int(t0 * SR)
    t = np.arange(n) / SR
    r = rand(1.5, 1.9); tr = ln * 0.6
    freq = np.where(t < tr, f * np.power(r, t / tr), f * r)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    att = 0.004
    g = np.where(t < att, peak * t / att, peak * np.power(0.0001 / peak, np.clip((t - att) / (ln - att), 0, 1)))
    g[t > ln] = 0
    buf[i0:i0 + n] += np.sin(phase) * g
    m = int(0.01 * SR)
    noise = (rng.random(m) * 2 - 1) * (1 - np.arange(m) / m)
    # one-pole high-pass around 2.5 kHz
    a = np.exp(-2 * np.pi * 2500 / SR); hp = np.zeros(m); prev_x = prev_y = 0
    for k in range(m):
        prev_y = a * (prev_y + noise[k] - prev_x); prev_x = noise[k]; hp[k] = prev_y
    buf[i0:i0 + m] += hp * peak * 0.25


PLAY = {
    "tap": lambda b: drop(b, 0.03, rand(1100, 1450), 0.12, 0.22),
    "gutter": lambda b: drop(b, 0.03, rand(480, 720), 0.2, 0.26),
    "cave": lambda b: drop(b, 0.03, rand(700, 980), 0.26, 0.2),
    "rain": lambda b: [drop(b, 0.03 + rand(0, 0.25), rand(900, 1900), 0.09, 0.14) for _ in range(1 + int(rand(0, 3)))],
}


def echo(dry, wet_gain):
    # delay 0.34 s, feedback 0.45 through a 1.8 kHz low-pass, as the website's drip bus
    d = int(0.34 * SR); out = dry.copy(); a = np.exp(-2 * np.pi * 1800 / SR)
    loopbuf = dry.copy()
    for _ in range(8):
        shifted = np.zeros_like(loopbuf); shifted[d:] = loopbuf[:-d]
        lp = np.zeros_like(shifted); y = 0.0
        for k in range(len(shifted)):
            y = (1 - a) * shifted[k] + a * y; lp[k] = y
        out += lp * wet_gain
        loopbuf = lp * 0.45
    return out


for name, fn in PLAY.items():
    for v in range(3):
        b = np.zeros(int(3.0 * SR)); fn(b)
        y = echo(b, 0.7 if name == "cave" else 0.12)
        y = y.astype(np.float32)
        subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "aac", "-b:a", "64k",
                        f"{OUT}/drip_{name}_{v}.m4a"], input=y.tobytes(), check=True)
        print(name, v, float(np.abs(y).max()))
