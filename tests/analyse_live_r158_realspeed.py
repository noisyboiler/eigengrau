# Real-speed r158 capture: silence floor between last snore and gasp, gasp segment extraction to WAV for analyse_gasp_file.py
import wave, sys
import numpy as np
w = wave.open('/app/tests/apnoea_live_r158_realspeed.wav'); sr = w.getframerate()
raw = w.readframes(w.getnframes()); x = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32767
db = lambda v: 20*np.log10(max(v, 1e-9))
g = float(sys.argv[1]) if len(sys.argv) > 1 else 24.29
for name, a, b in [("snore1", 1.5, 4.5), ("snore2", 6.0, 9.0), ("snore3", 10.6, 13.5), ("silence", 13.6, g - 0.05), ("gasp", g - 0.05, g + 0.75), ("after", g + 0.8, len(x)/sr)]:
    s = x[int(a*sr):int(b*sr)]
    nz = np.nonzero(np.abs(s) > 0)[0]
    print(f"{name:8s} {a:5.2f}-{b:5.2f}s peak {db(np.abs(s).max()):7.1f} dBFS rms {db(np.sqrt(np.mean(s**2))):7.1f}  max int16 {int(np.abs(s).max()*32767)}  last nonzero {((nz[-1]/sr)+a) if len(nz) else None}")
seg = (x[int((g-0.05)*sr):int((g+0.75)*sr)] * 32767).astype(np.int16)
o = wave.open('/app/tests/apnoea_live_r158_gasp_only.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(seg.tobytes()); o.close()
print("gasp seg written")
