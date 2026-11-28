# Round 160: stable-line check (spectral line persistence across frames) + envelope autocorrelation at grain-hop lags (5-40ms)
import sys, numpy as np
sys.path.insert(0, '/app/tests'); from analyse_r160_clip import load, db
x, sr, _, _ = load(sys.argv[1]); a, b = float(sys.argv[2]), float(sys.argv[3])
s = x[int(a*sr):int(b*sr)]
N = 4096; fr = np.fft.rfftfreq(N, 1/sr); frames = []
for st in range(0, len(s)-N, N//4):
    m = np.abs(np.fft.rfft(s[st:st+N]*np.hanning(N)))**2; frames.append(m/m.sum())
F = np.array(frames); L = F.mean(0)
# line salience: LTAS vs 300Hz-wide median background
k = int(300/(sr/N)); bg = np.array([np.median(L[max(0,i-k):i+k]) for i in range(len(L))])
sal = db(np.sqrt(L/(bg+1e-20)))*2
sel = (fr > 200) & (fr < 8000); idx = np.argsort(sal[sel])[-8:][::-1]
print(f"{a}-{b}s, {len(F)} frames. Top LTAS lines over local median (dB):", ', '.join(f"{fr[sel][i]:.0f}Hz +{sal[sel][i]:.1f}" for i in idx))
# persistence: fraction of frames where each top line bin is >10 dB above that frame's local median
for i in idx[:4]:
    j = np.where(sel)[0][i]; c = 0
    for m in F:
        c += m[j] > 10*np.median(m[max(0,j-k):j+k])
    print(f"   {fr[j]:.0f}Hz present (>10dB over local) in {100*c/len(F):.0f}% of frames")
h = int(sr*0.0005); ev = np.array([np.sqrt(np.mean(s[i:i+h]**2)) for i in range(0, len(s)-h, h)])
tr = np.convolve(ev, np.ones(80)/80, 'same'); r = (ev-tr)/(tr+1e-9); r = r[80:-80]; r -= r.mean()
ac = np.correlate(r, r, 'full')[len(r)-1:]; ac /= ac[0]
lags = np.arange(len(ac))*0.5
print("   env autocorr (lag ms: r):", ' '.join(f"{l:.1f}:{ac[int(l*2)]:.2f}" for l in (5, 8, 10, 11.6, 12.5, 13.5, 15, 20, 25, 37.5)))
pk = 10 + np.argmax(ac[10:81]); print(f"   max env autocorr 5-40ms at {lags[pk]:.1f}ms r={ac[pk]:.2f}")
