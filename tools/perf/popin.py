"""Things in view but not drawn yet, from runs with --popin:  python3 tools/perf/popin.py <run> [<run>...]"""
import json,sys,statistics as st
for r in sys.argv[1:]:
    p=json.load(open(f'perf-out/{r}/probe.json')); O=p.get('popin'); print('##',r,p['meta'].get('sha'))
    if not O: print('  no --popin data'); continue
    ph=p['phases']; at=dict((ph[x[0]],x[1]) for x in p['phaseAt']); end=max(f[0] for f in p['frames'])
    for i,n in enumerate(ph):
        if n in('boot','intro'): continue
        F=[f for f in O['frames'] if f[1]==i]; R=[x for x in O['recs'] if x[1]==i]; later=[at[m] for m in ph[i+1:] if m in at]; dur=((later[0] if later else end)-at[n])/1000; tot=sum(1 for f in p['frames'] if f[3]==i)
        if not dur: continue
        one=[x for x in R if not x[6]]; close=[x for x in one if 0<=x[3]<15]
        print(f'  {n}: {dur:.0f} s, {tot} frames, {len(F)} with something missing; put-off draws in view per second {sum(f[2] for f in F)/dur:.1f} (within 15 m {sum(f[3] for f in F)/dur:.1f}); most missing in one frame {max([f[2] for f in F] or [0])}; objects that came late {len(R)}')
        w=[x[2] for x in close if x[2]>=0]; print(f'    within 15 m: {len(close)} late, longest wait {max(w or [0])} ms, median {st.median(w) if w else 0:.0f} ms, never drawn {sum(x[2]<0 for x in close)}')
        for x in sorted(close,key=lambda x:-(x[2] if x[2]>=0 else 1e9))[:6]: print(f'      {x[2]} ms at {x[3]} m  {x[4]} [{x[5]}]')
