# Analyse a live Sleep Apnoea WAV capture: event segmentation, levels, 300Hz-HP level, spectral flatness, periodicity
import sys, wave
import numpy as np


w = wave.open(sys.argv[1] if len(sys.argv) > 1 else '/app/tests/apnoea_live_cycle.wav')
sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
db = lambda v: 20 * np.log10(max(v, 1e-9))
def highpass(sig, f, q=0.7071):
    # RBJ biquad high-pass (same as a Web Audio "highpass" biquad)
    w0 = 2 * np.pi * f / sr; al = np.sin(w0) / (2 * q); c = np.cos(w0)
    b0, b1, b2 = (1 + c) / 2, -(1 + c), (1 + c) / 2; a0, a1, a2 = 1 + al, -2 * c, 1 - al
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = np.zeros_like(sig); x1 = x2 = y1 = y2 = 0.0
    for n, v in enumerate(sig):
        o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2, x1, y2, y1 = x1, v, y1, o; y[n] = o
    return y
hp = highpass(x, 300)
win = int(sr * 0.02)
e = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, len(x) - win, win)])
act = e > 10 ** (-70 / 20)
events, i = [], 0
while i < len(act):
    if act[i]:
        j = i
        while j < len(act) and (act[j] or (j + 15 < len(act) and act[j:j + 15].any())): j += 1
        events.append((i * win, j * win)); i = j
    else: i += 1

def flat(seg):
    N = 2048; fl, wt = 0, 0
    k0, k1 = int(100 * N / sr), int(8000 * N / sr)
    for s in range(0, len(seg) - N, N // 2):
        m = np.abs(np.fft.rfft(seg[s:s + N] * np.hanning(N)))[k0:k1] ** 2 + 1e-20
        E = m.sum(); fl += np.exp(np.mean(np.log(m))) / np.mean(m) * E; wt += E
    return fl / wt if wt else 0

def cent(seg):
    m = np.abs(np.fft.rfft(seg)) ** 2; f = np.fft.rfftfreq(len(seg), 1 / sr); return (m * f).sum() / m.sum()

def periodicity(seg, fmin, fmax):
    N = int(sr * 0.04); vals = []
    for s in range(0, len(seg) - N - int(sr / fmin), N):
        a = seg[s:s + N]
        if np.sum(a * a) < 1e-10: continue
        best = 0
        for L in range(int(sr / fmax), int(sr / fmin) + 1):
            b = seg[s + L:s + L + N]; best = max(best, np.dot(a, b) / np.sqrt(np.dot(a, a) * np.dot(b, b) + 1e-20))
        vals.append(best)
    return float(np.median(vals)) if vals else 0

print(f"sr={sr} dur={len(x)/sr:.1f}s overall peak {db(np.max(np.abs(x))):.1f} dBFS")
for a, b in events:
    seg, sh = x[a:b], hp[a:b]
    d = (b - a) / sr
    if d < 0.4: print(f"skip short event t={a/sr:.2f}s dur={d:.2f}s"); continue
    kind = 'gasp' if np.max(np.abs(seg)) > 0.1 else 'snore'
    rng = (300, 520) if kind == 'gasp' else (40, 80)
    core = seg[int(0.25 * sr):int(min(d, 1.3) * sr)] if kind == 'gasp' else seg[int(0.15 * sr):int(1.0 * sr)]
    print(f"{kind:5s} t={a/sr:6.2f}s dur={d:4.2f}s peak {db(np.max(np.abs(seg))):6.1f} rms {db(np.sqrt(np.mean(seg**2))):6.1f} | 300HP peak {db(np.max(np.abs(sh))):6.1f} rms {db(np.sqrt(np.mean(sh**2))):6.1f} | flat {flat(core):.4f} cent {cent(core):6.0f}Hz periodicity {periodicity(core, *rng):.2f}")
gaps = [(events[k + 1][0] - events[k][1]) / sr for k in range(len(events) - 1)]
print("gaps between events (s):", [round(g, 2) for g in gaps])
