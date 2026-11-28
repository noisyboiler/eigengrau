# Round 141 offline analysis of recorded train audio (from r141_rec_init.js recordings)
import json, sys
import numpy as np

def load(p):
    r = json.load(open(p)); sr = r["sr"]
    return sr, {k: np.array(v, dtype=np.float64) for k, v in r["data"].items()}, r.get("samp")

db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
pk = lambda x: 20 * np.log10(np.max(np.abs(x)) + 1e-9)

def band(x, sr, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def levels(p):
    sr, D, samp = load(p)
    print("==", p)
    for k, x in D.items():
        print(f"  {k}: RMS {db(x):.1f} dB  peak {pk(x):.1f} dB  300-3k {db(band(x, sr, 300, 3000)):.1f} dB")
    if "vol" in D and "other" in D:
        print(f"  train-music full {db(D['vol']) - db(D['other']):.1f} dB, laptop band {db(band(D['vol'], sr, 300, 3000)) - db(band(D['other'], sr, 300, 3000)):.1f} dB")
    if samp:
        tr = [s["train"]["rms"] for s in samp if s["train"]]
        print(f"  probe __samp train rms mean {np.mean(tr):.1f} (n={len(tr)})")
    return sr, D

def onsets(sr, h):
    env = np.convolve(np.abs(band(h, sr, 60, 4000)), np.ones(int(sr * 0.003)) / int(sr * 0.003), mode="same")
    thr = np.max(env) * 0.35
    above = env > thr; on = []; last = -1e9
    for idx in np.where(np.diff(above.astype(int)) == 1)[0]:
        if idx - last > sr * 0.04: on.append(idx / sr); last = idx
    return np.array(on), env

if __name__ == "__main__":
    sr, D = levels("/tmp/r141_steady100.json")
    levels("/tmp/r141_steady150.json")
    h = D["hits"]
    on, env = onsets(sr, h)
    print("onsets:", np.round(on, 3).tolist())
    print("diffs:", np.round(np.diff(on), 3).tolist())
    # peak amplitude per onset
    print("onset peaks dB:", [round(pk(h[int(t * sr):int(t * sr) + int(0.08 * sr)]), 1) for t in on])
    # spectrum of a single clack window (first 70ms) vs whole
    X = np.abs(np.fft.rfft(h * np.hanning(len(h)))); f = np.fft.rfftfreq(len(h), 1 / sr)
    tot = np.sum(X ** 2)
    def be(lo, hi): return 10 * np.log10(np.sum(X[(f >= lo) & (f < hi)] ** 2) / tot + 1e-12)
    for lo, hi in [(20, 150), (150, 400), (400, 600), (600, 800), (800, 890), (890, 930), (930, 1340), (1340, 1400), (1400, 1810), (1810, 1870), (1870, 3000)]:
        print(f"  band {lo}-{hi} Hz: {be(lo, hi):.1f} dB rel total")
    m = (f > 450) & (f < 2600); fm = f[m]; Xm = X[m]; peaks = []
    for j in np.argsort(Xm)[::-1]:
        if all(abs(fm[j] - p) > 60 for p in peaks): peaks.append(fm[j])
        if len(peaks) >= 5: break
    print("top peaks 450-2600 Hz:", sorted(round(p) for p in peaks))
    # mid band (450-2600) excluding ring partial neighborhoods: is energy concentrated in partials?
    ringmask = np.zeros_like(fm, bool)
    for p in (910, 1370, 1840): ringmask |= np.abs(fm - p) < 30
    print(f"  450-2600 energy in ring partials (+-30Hz): {100 * np.sum(Xm[ringmask] ** 2) / np.sum(Xm ** 2):.1f}%")
