# Band energy split + centroid per event of a live Sleep Apnoea WAV (complements analyse_live_wav.py)
import sys, wave
import numpy as np

w = wave.open(sys.argv[1])
sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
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
edges = [0, 20, 80, 300, 1000, 5000, sr / 2]
for a, b in events:
    seg = x[a:b]
    m = np.abs(np.fft.rfft(seg)) ** 2; f = np.fft.rfftfreq(len(seg), 1 / sr); tot = m.sum()
    sh = [100 * m[(f >= edges[k]) & (f < edges[k + 1])].sum() / tot for k in range(len(edges) - 1)]
    kind = 'gasp' if np.max(np.abs(seg)) > 0.1 else 'snore'
    print(f"{kind:5s} t={a/sr:6.2f}s cent {(m*f).sum()/tot:6.0f}Hz | <20 {sh[0]:5.2f}% 20-80 {sh[1]:5.2f}% 80-300 {sh[2]:5.2f}% 300-1k {sh[3]:5.2f}% 1-5k {sh[4]:5.2f}% >5k {sh[5]:5.2f}%")
silent = [(events[k][1], events[k + 1][0]) for k in range(len(events) - 1)]
big = max(silent, key=lambda s: s[1] - s[0]) if silent else None
if big: print(f"longest gap {(big[1]-big[0])/sr:.2f}s max int16 in gap = {int(np.max(np.abs(x[big[0]:big[1]]))*32767)}")
