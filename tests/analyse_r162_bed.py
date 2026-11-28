# Round 162: ambient music bed steadiness in Sleep Apnoea (silence vs snore vs gasp)
import json, numpy as np, sys
d=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'r162_amb_log.json'))
S=[s for s in d['S'] if s['ph'] and s['r'] is not None]
t0=S[0]['t']
by={}
for s in S: by.setdefault(s['ph'],[]).append(s)
for ph,L in by.items():
    g=np.array([x['g'] for x in L]); r=np.array([x['r'] for x in L])
    print(f"{ph:8s} n={len(L)} busGain min={g.min():.4f} max={g.max():.4f} ambRMS mean={r.mean():.1f} dB sd={r.std():.1f} min={r.min():.1f}")
G=np.array([x['g'] for x in S]); print('overall bus gain range',G.min(),G.max())
# snore windows: 0..2.5 s after each snore count increment
inc=[i for i in range(1,len(S)) if S[i]['sn']>S[i-1]['sn']]
ws=[];wn=[]
for i,s in enumerate(S):
    near=any(0<=i-j<25 for j in inc)
    (ws if near else wn).append(s['r'])
sil=[s['r'] for s in S if s['ph']=='silence']
print(f"amb RMS during snores {np.mean(ws):.1f} dB, silence {np.mean(sil):.1f} dB, diff {np.mean(ws)-np.mean(sil):+.1f} dB")
pre=[s['pre'] for s in S if s['pre'] is not None]; print('limiter in peak max dBFS',max(pre))
print('srcLog',[ (round(x['t']-d['t0'],1), round(x['dur'],2), x['echoed']) for x in d['log']])
