# Round 161: gasp echo check. For each gasp (dur ~1.54) in a live limiter capture: waveform autocorr peak at 0.28-0.42 s lag (echo repeats),
# HP>1.2k tail energy after the dry gasp ends (reverb/echo tail), and peaks; for snores (dur>2) far from gasps: autocorr at the same lags.
import wave, json, sys, numpy as np
def hpf(v, fc, sr):
    F = np.fft.rfft(v); f = np.fft.rfftfreq(len(v), 1 / sr); F[f < fc] = 0; return np.fft.irfft(F, len(v))
tag = sys.argv[1]
w = wave.open(f'/app/tests/apnoea_live_{tag}_full.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32767
info = json.load(open(f'/app/tests/apnoea_live_{tag}_log.json')); t0 = info['t0']
db = lambda v: 20 * np.log10(max(v, 1e-9))
hp = hpf(x, 1200, sr)
print(f"{tag}: {len(x)/sr:.1f}s, master peak {db(np.abs(x).max()):.2f} dBFS")
def ac_peak(seg, lo=0.26, hi=0.45):
    seg = seg - seg.mean(); n = len(seg); f = np.fft.rfft(seg, 2 * n); r = np.fft.irfft(f * np.conj(f))[:n]; r /= r[0]
    a, b = int(lo * sr), int(hi * sr); k = a + np.argmax(r[a:b]); return r[k], k / sr
seen = set(); gs = []
for e in info['log']:
    key = round(e['t'], 3)
    if e['loop'] or key in seen: continue
    seen.add(key); gs.append(e)
gasps = [e for e in gs if 1.2 < e['dur'] < 1.8]; snores = [e for e in gs if e['dur'] > 2]
for g in gasps:
    a = g['t'] + 0.03 - t0; s = int(a * sr); L = g['dur'] / g['rate']
    r, lag = ac_peak(hp[s:s + int(1.4 * sr)])
    body = np.sqrt(np.mean(hp[s:s + int(1.0 * sr)] ** 2)); tail = np.sqrt(np.mean(hp[s + int((L + 0.02) * sr):s + int((L + 0.6) * sr)] ** 2))
    print(f"gasp @{a:.2f}s echoed={g.get('echoed')} peak {db(np.abs(x[s:s+int(3*sr)]).max()):.2f} dBFS | autocorr peak {r:.3f} at lag {lag:.3f}s | HP tail(L..L+0.6s) rel body {db(tail)-db(body):.1f} dB")
for e in snores:
    a = e['t'] - t0; s = int(a * sr)
    if any(0 < a - (g['t'] - t0) < 3.5 for g in gasps) or s < 0 or s + int(e['dur'] * sr) > len(x): continue
    seg = x[s:s + int(e['dur'] * sr)]; r, lag = ac_peak(hp[s:s + int(e['dur'] * sr)])
    print(f"snore @{a:.2f}s peak {db(np.abs(seg).max()):.1f} dBFS | HP autocorr peak {r:.3f} at {lag:.3f}s")
