# Peak picking on the gasp's loudest part: harmonic series (voiced/trumpet) vs single narrow resonance (whistly air) vs broadband
import wave, sys
import numpy as np
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else '/app/frontend/public/sounds/gasp-cc0.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32767
for t0, t1 in [(0.03, 0.10), (0.10, 0.17), (0.17, 0.24), (0.24, 0.32)]:
    s = x[int(t0*sr):int(t1*sr)]
    N = 8192; m = np.abs(np.fft.rfft(s*np.hanning(len(s)), N)); fr = np.fft.rfftfreq(N, 1/sr)
    mdb = 20*np.log10(m/m.max()+1e-9)
    pk = [i for i in range(2, len(m)-2) if m[i] == m[i-2:i+3].max() and mdb[i] > -20 and fr[i] < 8000]
    print(f"{t0:.2f}-{t1:.2f}s peaks within 20dB: {[(int(fr[i]), round(mdb[i],1)) for i in pk][:14]}")
    # -3 dB bandwidth of main peak
    i0 = np.argmax(m); lo = i0; hi = i0
    while lo > 0 and mdb[lo] > -3: lo -= 1
    while hi < len(m)-1 and mdb[hi] > -3: hi += 1
    print(f"   main peak {fr[i0]:.0f} Hz, -3dB bw {fr[hi]-fr[lo]:.0f} Hz (Q={fr[i0]/(fr[hi]-fr[lo]+1e-9):.1f})")
    # cepstrum check for harmonic spacing 80-600 Hz
    c = np.abs(np.fft.irfft(np.log(m+1e-9))); q = np.arange(len(c))/sr
    k = (q > 1/600) & (q < 1/80)
    print(f"   cepstral peak {c[k].max()/np.median(c[k]):.1f}x median at f0~{1/q[k][np.argmax(c[k])]:.0f} Hz")
