# Round 160: is the <1kHz periodicity real voicing or just a narrow resonance? compare to surrogate noise with the same smoothed (200Hz) frame spectra
import sys, numpy as np
sys.path.insert(0,'/app/tests'); from analyse_r160_clip import load, db
x,sr,_,_=load(sys.argv[1]); rng=np.random.default_rng(1)
N=int(0.04*sr); lo,hi=int(sr/400),int(sr/100)
def corr(f):
    X=np.fft.rfft(f*np.hanning(len(f))); F=np.fft.rfftfreq(len(f),1/sr); X[F>1000]=0; g=np.fft.irfft(X,len(f)); g-=g.mean()
    ac=np.correlate(g,g,'full')[len(g)-1:]; ac/=ac[0]+1e-12; return ac[lo:hi].max()
def ceps(f):
    m=np.abs(np.fft.rfft(f*np.hanning(len(f)),8192))+1e-9; c=np.fft.irfft(np.log(m)); q=np.arange(len(c))/sr
    sel=(q>1/400)&(q<1/90); return c[sel].max()/np.std(c[(q>0.0015)&(q<0.02)])
a=[];b=[];ca=[];cb=[]
for st in range(0,int(0.95*sr)-N,N//2):
    f=x[st:st+N]
    if db(np.sqrt(np.mean(f**2)))<-30: continue
    M=np.abs(np.fft.rfft(f)); k=int(200/(sr/N)); Ms=np.convolve(M,np.ones(k)/k,'same')
    s=np.fft.irfft(Ms*np.exp(2j*np.pi*rng.random(len(Ms))),N)
    a.append(corr(f)); b.append(corr(s)); ca.append(ceps(f)); cb.append(ceps(s))
print(f"F0-lag corr (<1k): clip median {np.median(a):.2f} vs surrogate {np.median(b):.2f}; cepstral peak z (90-400Hz): clip median {np.median(ca):.1f} max {np.max(ca):.1f} vs surrogate median {np.median(cb):.1f} max {np.max(cb):.1f}")
print("per-frame cepstral peak z@F0:", end=' ')
for st in range(0,int(0.95*sr)-N,N//2):
    f=x[st:st+N]; m=np.abs(np.fft.rfft(f*np.hanning(N),8192))+1e-9; c=np.fft.irfft(np.log(m)); q=np.arange(len(c))/sr
    sel=np.where((q>1/400)&(q<1/90))[0]; j=sel[np.argmax(c[sel])]; z=c[j]/np.std(c[(q>0.0015)&(q<0.02)])
    print(f"{st/sr:.2f}:{z:.0f}@{1/q[j]:.0f}", end=' ')
print()
