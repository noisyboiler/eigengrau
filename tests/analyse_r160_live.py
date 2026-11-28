# Round 160: cut each live gasp (dur 1.54) from the full limiter capture, run the clip analysis, save gasp-only WAV, report snore peaks
import wave, json, sys, numpy as np
sys.path.insert(0, '/app/tests'); from analyse_r160_clip import load, analyse, db
tag = sys.argv[1] if len(sys.argv) > 1 else 'r160'
x, sr, _, _ = load(f'/app/tests/apnoea_live_{tag}_full.wav'); info = json.load(open(f'/app/tests/apnoea_live_{tag}_log.json')); t0 = info['t0']
print(f"full {len(x)/sr:.1f}s peak {db(np.abs(x).max()):.2f} dBFS")
gs = [e for e in info['log'] if 1.2 < e['dur'] < 1.8 and not e['loop']]; segs = []
for k, g in enumerate(gs):
    a = g['t'] + 0.03 - t0; seg = x[int((a - 0.1) * sr):int((a + 1.85) * sr)]
    # check nothing else starts within the gasp window
    other = [round(e['t']-g['t'],2) for e in info['log'] if e is not g and not e['loop'] and -3 < e['t'] - g['t'] < 1.8]
    print(f"\n### live gasp {k+1} at {a:.2f}s rate {g['rate']:.4f} (expected length {g['dur']/g['rate']:.3f}s); other sources overlapping (rel s): {other}")
    analyse(seg, sr, f'gasp{k+1}'); segs.append(seg)
out = np.concatenate(sum([[s, np.zeros(int(0.3*sr))] for s in segs], []))
wo = wave.open(f'/app/tests/apnoea_live_{tag}_gasp_only.wav', 'wb'); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr); wo.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); wo.close()
for e in info['log']:
    if e['dur'] > 2 and not e['loop']:
        a = int((e['t'] - t0) * sr); sg = x[max(a,0):a+int(e['dur']*sr)]
        if len(sg) > sr: print(f"snore at {e['t']-t0:.2f}s peak {db(np.abs(sg).max()):.1f} dBFS")
