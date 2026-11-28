# Segment the live r158 capture: events, per-event peak/duration, silence floor between events, and gasp tonal metrics
import wave, sys
import numpy as np
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else '/app/tests/apnoea_live_r158b.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
db = lambda v: 20*np.log10(max(v, 1e-9))
win = int(sr*0.02)
e = np.array([np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0, len(x)-win, win)])
act = e > 10**(-75/20)
ev, i = [], 0
while i < len(act):
    if act[i]:
        j = i
        while j < len(act) and (act[j] or act[j:j+10].any()): j += 1
        ev.append((i*win, j*win)); i = j
    else: i += 1
prev = None
for a, b in ev:
    s = x[a:b]; pk = np.abs(s).max(); kind = 'GASP' if pk > 0.15 else 'snore'
    gap = (a - prev)/sr if prev is not None else 0
    gapmax = db(np.abs(x[prev:a]).max()) if prev is not None and a > prev else None
    print(f"{kind:5s} t={a/sr:6.2f}s dur={(b-a)/sr:.2f}s peak={db(pk):6.1f} dBFS  gap_before={gap:.2f}s gap_max={gapmax if gapmax is None else round(gapmax,1)}")
    if kind == 'GASP':
        p = np.argmax(np.abs(s)); act10 = [db(np.sqrt(np.mean(s[k:k+441]**2))) for k in range(0, len(s)-441, 441)]
        m = max(act10); print("   env10ms:", ' '.join(str(int(v-m)) for v in act10[:40]))
        # count onsets
        on = sum(1 for k in range(1, len(act10)) if act10[k] > m-25 and act10[k-1] <= m-25)
        print(f"   onsets(-25dB): {on + (1 if act10[0] > m-25 else 0)}")
    prev = b
print(f"overall peak {db(np.abs(x).max()):.2f} dBFS, n events {len(ev)}")
