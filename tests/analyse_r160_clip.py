# Round 160: analyse a gasp clip (file or live cut): length, active -30dB, onsets, peak, tonal share, periodicity, bands, envelope modulation spectrum (grain artefacts ~80Hz)
import wave, sys, numpy as np
db = lambda v: 20 * np.log10(v + 1e-12)

def load(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); sw = w.getsampwidth()
    raw = w.readframes(w.getnframes())
    x = np.frombuffer(raw, dtype={2: np.int16, 4: np.int32}[sw]).astype(np.float64) / (2 ** (8 * sw - 1))
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    return x, sr, ch, sw

def analyse(x, sr, label):
    H = int(sr * 0.005)
    e = np.array([np.sqrt(np.mean(x[i:i+H]**2)) for i in range(0, len(x) - H, H)])
    ed = db(e) - db(e.max()); above = np.where(ed > -30)[0]; on, off = above[0], above[-1]
    cross20 = int(np.sum((ed[1:] > -20) & (ed[:-1] <= -20)))
    # onset count with smoothed envelope (50ms) to avoid counting texture flicker
    k = 10; es = np.convolve(e, np.ones(k)/k, 'same'); eds = db(es) - db(es.max())
    cross20s = int(np.sum((eds[1:] > -20) & (eds[:-1] <= -20)))
    ipk = int(np.argmax(e))
    print(f"== {label}: len {len(x)/sr:.3f}s peak {db(np.abs(x).max()):.2f} dBFS, active(-30dB) {(off-on)*5/1000:.3f}s [{on*5}..{off*5}ms], -20dB onsets raw {cross20} smoothed {cross20s}, peak env at {(ipk-on)*5}ms after onset")
    print("   env dB (50ms steps):", ' '.join(f"{v:.0f}" for v in eds[on:off+4:10]))
    s = x[on*H:(off+1)*H]
    S = np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2; F = np.fft.rfftfreq(len(s), 1/sr)
    b = lambda a, c: S[(F >= a) & (F < c)].sum() / S.sum() * 100
    print(f"   bands <500 {b(0,500):.1f}% 0.5-1k {b(500,1000):.1f}% 1-3k {b(1000,3000):.1f}% 3-8k {b(3000,8000):.1f}% >8k {b(8000,sr/2):.1f}%")
    N = 1024; tot = ton = 0; maxper = 0; pers = []; peaks = []
    for st in range(0, len(s) - N, N // 2):
        f = s[st:st+N]; m = np.abs(np.fft.rfft(f * np.hanning(N), 4096)) ** 2; fr = np.fft.rfftfreq(4096, 1/sr)
        E = m.sum()
        if E < 1e-8: continue
        kk = (fr > 300) & (fr < 5000); i = np.argmax(np.where(kk, m, 0))
        t = m[(fr > fr[i]-60) & (fr < fr[i]+60)].sum(); tot += E; ton += t
        ac = np.correlate(f - f.mean(), f - f.mean(), 'full')[N-1:]; ac /= ac[0] + 1e-12
        per = ac[int(sr/1000):int(sr/60)].max(); maxper = max(maxper, per); pers.append(per); peaks.append(fr[i])
    print(f"   tonal share (120Hz band at peak 0.3-5k) {100*ton/tot:.1f}%  max periodicity {maxper:.2f} median {np.median(pers):.2f}; peak freqs spread {np.min(peaks):.0f}-{np.max(peaks):.0f}Hz (std {np.std(peaks):.0f})")
    # envelope modulation spectrum: 1ms-hop RMS envelope of active part, detrended by 40ms smoothing, FFT
    h = int(sr * 0.001)
    ev = np.array([np.sqrt(np.mean(s[i:i+h]**2)) for i in range(0, len(s) - h, h)])
    tr = np.convolve(ev, np.ones(40)/40, 'same'); r = (ev - tr) / (tr + 1e-9); r = r[40:-40]
    M = np.abs(np.fft.rfft(r * np.hanning(len(r)))) ** 2; fm = np.fft.rfftfreq(len(r), 0.001)
    band = lambda a, c: M[(fm >= a) & (fm < c)].mean()
    ref = band(30, 300)
    for target in (80,):
        pk = band(target - 4, target + 4)
        print(f"   env-mod: 76-84Hz mean / 30-300Hz mean = {pk/ref:.2f}x ({db(np.sqrt(pk/ref)):.1f} dB)", end='')
    sel = (fm > 20) & (fm < 400); top = np.argsort(M[sel])[-5:][::-1]
    print("; top env-mod peaks:", ', '.join(f"{fm[sel][j]:.0f}Hz({M[sel][j]/ref:.1f}x)" for j in top))
    # harmonic check for 80Hz comb: compare 160, 240 too
    print("   80/160/240Hz ratios:", ' '.join(f"{band(f-4,f+4)/ref:.2f}" for f in (80, 160, 240)))

if __name__ == '__main__':
    x, sr, ch, sw = load(sys.argv[1]); print(f"{sys.argv[1]}: sr {sr} ch {ch} bytes/sample {sw}")
    analyse(x, sr, 'file')
