# Analyse a gasp WAV (file or live capture segment): duration, peak, onsets, envelope, periodicity/f0 (tonal check), flatness, bands
import sys, wave
import numpy as np

path = sys.argv[1] if len(sys.argv) > 1 else '/app/frontend/public/sounds/gasp-cc0.wav'
w = wave.open(path)
sr, ch = w.getframerate(), w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
if ch > 1: x = x.reshape(-1, ch).mean(1)
db = lambda v: 20 * np.log10(max(v, 1e-9))
print(f"sr={sr} ch={ch} dur={len(x)/sr:.3f}s peak={db(np.abs(x).max()):.2f} dBFS rms={db(np.sqrt(np.mean(x**2))):.1f} dc={x.mean():.5f}")
print(f"first/last sample abs: {abs(x[0]):.4f} {abs(x[-1]):.4f}; clipped samples: {(np.abs(x) > 0.999).sum()}")
win = int(sr * 0.01)
e = np.array([np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0, len(x)-win, win)])
edb = np.array([db(v) for v in e])
pk = edb.max()
print("envelope 10ms (dB rel peak):", ' '.join(f"{v-pk:.0f}" for v in edb))
act = edb > pk - 30
on = [i for i in range(1, len(act)) if act[i] and not act[i-1]] + ([0] if act[0] else [])
print(f"onsets above -30dB rel: {len(on)} at {[round(i*0.01,2) for i in sorted(on)]}")
a = np.argmax(act); b = len(act) - np.argmax(act[::-1])
print(f"active span {a*0.01:.2f}-{b*0.01:.2f}s ({(b-a)*0.01:.2f}s), peak at {np.argmax(edb)*0.01:.2f}s, attack(-20->peak) {(np.argmax(edb)-np.argmax(edb>pk-20))*10} ms")
seg = x[int(a*win):int(b*win)]
def periodicity(seg, fmin=70, fmax=600):
    N = int(sr*0.03); vals=[]; f0s=[]
    for s in range(0, len(seg)-N-int(sr/fmin), N//2):
        u = seg[s:s+N]
        if np.dot(u,u) < 1e-8: continue
        best, bl = 0, 0
        for L in range(int(sr/fmax), int(sr/fmin)+1):
            v = seg[s+L:s+L+N]; c = np.dot(u,v)/np.sqrt(np.dot(u,u)*np.dot(v,v)+1e-20)
            if c > best: best, bl = c, L
        vals.append(best); f0s.append(sr/bl)
    return np.array(vals), np.array(f0s)
p, f = periodicity(seg)
print(f"periodicity median {np.median(p):.3f} max {p.max():.3f}; frames>0.5: {(p>0.5).sum()}/{len(p)}; f0 per frame: {[int(v) for v in f]}")
N = 2048; fl=[]; ws=0; cs=[]
for s in range(0, len(seg)-N, N//2):
    m = np.abs(np.fft.rfft(seg[s:s+N]*np.hanning(N)))**2 + 1e-20
    fr = np.fft.rfftfreq(N, 1/sr); k = (fr>100)&(fr<8000)
    fl.append(np.exp(np.mean(np.log(m[k])))/np.mean(m[k])); cs.append((m*fr).sum()/m.sum())
print(f"flatness per frame {[round(v,3) for v in fl]}; centroid per frame {[int(v) for v in cs]}")
m = np.abs(np.fft.rfft(seg))**2; fr = np.fft.rfftfreq(len(seg), 1/sr); T = m.sum()
for lo, hi in [(0,300),(300,1000),(1000,3000),(3000,6000),(6000,sr/2)]:
    print(f"band {lo}-{int(hi)} Hz: {100*m[(fr>=lo)&(fr<hi)].sum()/T:.1f}%")
# peak-to-mean ratio of spectrum peaks (a 'trumpet' tone shows narrow strong harmonics)
mm = np.convolve(m, np.ones(51)/51, 'same'); k = (fr>150)&(fr<5000)
print(f"max narrow-peak / local-mean ratio (150-5k): {db(np.sqrt((m[k]/ (mm[k]+1e-20)).max())):.1f} dB at {fr[k][np.argmax(m[k]/(mm[k]+1e-20))]:.0f} Hz")
