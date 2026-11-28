# Round 159: cut each live gasp from the full limiter capture and measure peak, tonal share near 1.5 kHz, periodicity, band shares, envelope tail, onsets
import wave, json, numpy as np
w = wave.open('/app/tests/apnoea_live_r159_full.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
info = json.load(open('/app/tests/apnoea_live_r159_log.json'))
t0 = info['t0']
gasps = [e for e in info['log'] if abs(e['dur'] - 0.4876) < 0.01]
db = lambda v: 20 * np.log10(v + 1e-12)
print(f"full capture {len(x)/sr:.2f}s peak {db(np.abs(x).max()):.2f} dBFS")
# envelope 5 ms
H = int(sr * 0.005)
env = np.array([np.sqrt(np.mean(x[i:i+H]**2)) for i in range(0, len(x) - H, H)])
segs = []
for k, g in enumerate(gasps):
    exp = g['t'] + 0.03 - t0
    lo, hi = int((exp - 0.3) * sr), int((exp + 0.9) * sr)
    seg = x[max(lo, 0):hi]
    e = np.array([np.sqrt(np.mean(seg[i:i+H]**2)) for i in range(0, len(seg) - H, H)])
    pk = e.max(); ed = db(e) - db(pk)
    above = np.where(ed > -30)[0]
    on, off = above[0], above[-1]
    # onset count: rising crossings of -20 dB rel
    cross = np.sum((ed[1:] > -20) & (ed[:-1] <= -20))
    ipk = np.argmax(e)
    # tail: time from -3 dB after peak down to -30 dB
    after = ed[ipk:]
    last3 = ipk + np.where(after > -6)[0][-1]
    t_6_30 = (off - last3) * 5
    s = seg[on*H:(off+1)*H]
    print(f"\nGASP {k+1} rate {g['rate']:.3f} peak {db(np.abs(seg).max()):.2f} dBFS, above -30dB {(off-on)*5} ms, onsets(-20dB) {cross}, peak at {(ipk-on)*5} ms, last >-6dB->-30dB fall {t_6_30} ms")
    print("  env (dB rel, 10ms steps from onset):", ' '.join(f"{v:.0f}" for v in ed[on:off+3:2]))
    # spectral
    N = 1024; tot = ton = 0; maxper = 0; shares = []
    S = np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2; F = np.fft.rfftfreq(len(s), 1/sr)
    b = lambda a, c: S[(F >= a) & (F < c)].sum() / S.sum() * 100
    print(f"  bands: <1k {b(0,1000):.1f}%  1-3k {b(1000,3000):.1f}%  3-8k {b(3000,8000):.1f}%  >8k {b(8000,22050):.1f}%  1.44-1.56k {b(1440,1560):.1f}%")
    for st in range(0, len(s) - N, N // 2):
        f = s[st:st+N]; m = np.abs(np.fft.rfft(f * np.hanning(N), 4096)) ** 2; fr = np.fft.rfftfreq(4096, 1/sr)
        E = m.sum()
        if E < 1e-7: continue
        kk = (fr > 1000) & (fr < 2500); i = np.argmax(np.where(kk, m, 0))
        t = m[(fr > fr[i]-60) & (fr < fr[i]+60)].sum(); tot += E; ton += t
        ac = np.correlate(f - f.mean(), f - f.mean(), 'full')[N-1:]; ac /= ac[0] + 1e-12
        lag = slice(int(sr/1000), int(sr/60)); per = ac[lag].max(); maxper = max(maxper, per)
        print(f"    t={st/sr:.3f} rms {db(np.sqrt(np.mean(f**2))):6.1f} peak {fr[i]:5.0f}Hz tonal {100*t/E:5.1f}% period {per:.2f}")
    print(f"  energy-weighted tonal share {100*ton/tot:.1f}%  max periodicity {maxper:.2f}")
    segs.append(seg)
# save gasp-only WAV: each gasp window with 0.2s silence between
out = np.concatenate(sum([[sg, np.zeros(int(0.2*sr))] for sg in segs], []))
wo = wave.open('/app/tests/apnoea_live_r159_gasp_only.wav', 'wb'); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr)
wo.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes()); wo.close()
# snore peaks
for e in info['log']:
    if e['dur'] > 2 and not e['loop']:
        a = int((e['t'] - t0) * sr); sg = x[max(a,0):a + int(e['dur'] * sr)]
        if len(sg): print(f"snore at {e['t']-t0:.2f}s peak {db(np.abs(sg).max()):.1f} dBFS")
