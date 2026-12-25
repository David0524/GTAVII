import json,os,statistics as s
import sys; b='/tmp/claude-0/s/934102228163/scratchpad/res/'+(sys.argv[1] if len(sys.argv)>1 else 'hide-17')+'.json'
if not os.path.exists(b+'.part'): print('no readings'); raise SystemExit
r=json.load(open(b+'.part')); print(len(r),'readings of 72')
m=lambda i,p,k:[x[k] for x in r if x['side']==i and x['part']==p]
for k in ('frame','ms'):
    u=[s.median(m(i,'untouched',k)) if m(i,'untouched',k) else 0 for i in (0,1)]; print(k,'untouched',[[round(v) for v in m(i,'untouched',k)] for i in (0,1)])
    for p in dict.fromkeys(x['part'] for x in r):
        if p=='untouched' or not(m(0,p,k) and m(1,p,k)): continue
        a,c=[u[i]-s.median(m(i,p,k)) for i in (0,1)]; print(f"  {p:16} {a:6.0f} -> {c:6.0f}  growth {c-a:+6.0f}   B readings {[round(v) for v in m(1,p,k)]}  A {[round(v) for v in m(0,p,k)]} hidden {r[[i for i,x in enumerate(r) if x['part']==p and x['side']==0][0]]['flat']}/{r[[i for i,x in enumerate(r) if x['part']==p and x['side']==1][0]]['flat']}")
