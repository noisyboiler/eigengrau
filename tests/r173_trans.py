# r173: per-transition 1 s smoothed bus RMS and max 250 ms step within each blend window
import json, math
lg=[r for r in json.load(open('r173_log_run1.json')) if r['on']]
sw=[i for i in range(1,len(lg)) if lg[i]['v']!=lg[i-1]['v']]
def sm(i): 
    w=lg[max(0,i-2):i+2]; return round(10*math.log10(sum(10**(r['br']/10) for r in w)/len(w)),1)
for i in sw:
    a=lg[i]['t']; win=range(i-8,min(len(lg),i+40))
    steps=max(abs(lg[j]['br']-lg[j-1]['br']) for j in win)
    print(lg[i]['v'],'at',a,'max250msStep',steps,'smoothed:',[sm(j) for j in range(i-8,min(len(lg),i+40),4)])
