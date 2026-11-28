# Round 159: offline sim of the gasp chain (resample by rate -> peaking notch -> highshelf) comparing notch at 1500/rate (current) vs 1500*rate
import wave, numpy as np
def lfilter(b,a,x):
    y=np.zeros_like(x); x1=x2=y1=y2=0.
    for n,v in enumerate(x):
        o=b[0]*v+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2; x2,x1=x1,v; y2,y1=y1,o; y[n]=o
    return y
def resample(x,n): return np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
w = wave.open('/app/frontend/public/sounds/gasp-cc0.wav'); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16) / 32767.
def peaking(f0, Q, g):
    A = 10**(g/40); w0 = 2*np.pi*f0/sr; al = np.sin(w0)/(2*Q)
    b = [1+al*A, -2*np.cos(w0), 1-al*A]; a = [1+al/A, -2*np.cos(w0), 1-al/A]; return np.array(b)/a[0], np.array(a)/a[0]
def tonal(y):
    N=1024; T=E=0
    for s in range(0, len(y)-N, N//2):
        m=np.abs(np.fft.rfft(y[s:s+N]*np.hanning(N),4096))**2; fr=np.fft.rfftfreq(4096,1/sr); k=(fr>1000)&(fr<2500); i=np.argmax(np.where(k,m,0))
        T+=m[(fr>fr[i]-60)&(fr<fr[i]+60)].sum(); E+=m.sum()
    return 100*T/E
for r in [0.96, 1.0, 1.03]:
    y = resample(x, int(len(x)/r)); y = y[:int(0.235*sr)]
    for lab, f in [("1500/r", 1500/r), ("1500*r", 1500*r)]:
        for Q, g in [(4, -14), (6, -20)]:
            b, a = peaking(f, Q, g); print(f"rate {r} notch {lab} Q{Q} {g}dB tonal {tonal(lfilter(b, a, y)):.1f}%")
