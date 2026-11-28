# Tonal share of the gasp recording: per 23ms frame, energy within +-60 Hz of the strongest 1-2.5 kHz bin vs the frame total
import wave, sys
import numpy as np
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else '/app/frontend/public/sounds/gasp-cc0.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
N = 1024; tot_all = 0; ton_all = 0
for s in range(0, len(x)-N, N//2):
    f = x[s:s+N]; m = np.abs(np.fft.rfft(f*np.hanning(N), 4096))**2; fr = np.fft.rfftfreq(4096, 1/sr)
    E = m.sum();
    if E < 1e-6: continue
    k = (fr > 1000) & (fr < 2500); i = np.argmax(np.where(k, m, 0))
    t = m[(fr > fr[i]-60) & (fr < fr[i]+60)].sum()
    rms = 20*np.log10(np.sqrt(np.mean(f**2))+1e-9)
    tot_all += E; ton_all += t
    print(f"t={s/sr:.3f}s rms {rms:6.1f} dB  peak {fr[i]:6.0f} Hz  tonal share {100*t/E:5.1f}%")
print(f"energy-weighted tonal share (120 Hz band around peak): {100*ton_all/tot_all:.1f}%  (white noise reference over 0-22k would be ~0.5%; over a 1-3k breath band ~6%)")
