# Round 160: voicing check - autocorr restricted to F0 lags 100-400 Hz on 40ms frames (low-passed <1kHz), plus HNR-like estimate
import sys, numpy as np
sys.path.insert(0,'/app/tests'); from analyse_r160_clip import load, db
x,sr,_,_=load(sys.argv[1])
X=np.fft.rfft(x); F=np.fft.rfftfreq(len(x),1/sr); X[F>1000]=0; lp=np.fft.irfft(X,len(x))
N=int(0.04*sr); out=[]
for st in range(0,len(x)-N,N//2):
    f=lp[st:st+N]; f=f-f.mean(); ac=np.correlate(f,f,'full')[N-1:]; ac/=ac[0]+1e-12
    lo,hi=int(sr/400),int(sr/100); j=lo+np.argmax(ac[lo:hi]); out.append((st/sr,db(np.sqrt(np.mean(x[st:st+N]**2))),ac[j],sr/j))
v=[o for o in out if o[1]>-30]
print("frames (t, rms, F0-lag corr, Hz) with rms>-30:"); print(' '.join(f"{t:.2f}:{c:.2f}@{h:.0f}" for t,r,c,h in v))
print(f"voiced frames (corr>0.6): {sum(c>0.6 for _,_,c,_ in v)}/{len(v)}; median corr {np.median([c for _,_,c,_ in v]):.2f}")
