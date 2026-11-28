# Round 160: per-frame detail of a gasp clip: rms, spectral peak, tonal share, periodicity + lag (to locate any tone/vowel) and 5ms env around onset
import sys, numpy as np
sys.path.insert(0, '/app/tests'); from analyse_r160_clip import load, db
x, sr, _, _ = load(sys.argv[1])
H = int(sr*0.005); e = np.array([np.sqrt(np.mean(x[i:i+H]**2)) for i in range(0, len(x)-H, H)]); ed = db(e)-db(e.max())
print("first 200ms env (5ms):", ' '.join(f"{v:.0f}" for v in ed[:40]))
N = 2048
for st in range(0, len(x)-N, N//2):
    f = x[st:st+N]; m = np.abs(np.fft.rfft(f*np.hanning(N), 8192))**2; fr = np.fft.rfftfreq(8192, 1/sr); E = m.sum()
    kk = (fr > 300) & (fr < 5000); i = np.argmax(np.where(kk, m, 0)); t = m[(fr > fr[i]-60) & (fr < fr[i]+60)].sum()
    ac = np.correlate(f-f.mean(), f-f.mean(), 'full')[N-1:]; ac /= ac[0]+1e-12
    lo, hi = int(sr/1000), int(sr/60); j = lo+np.argmax(ac[lo:hi])
    cent = (m*fr).sum()/E
    print(f"t={st/sr:.3f} rms {db(np.sqrt(np.mean(f**2))):6.1f} pk {fr[i]:5.0f}Hz tonal {100*t/E:5.1f}% per {ac[j]:.2f}@{sr/j:5.0f}Hz centroid {cent:5.0f}")
