"""Allocators of the page (renderer) in Chromium memory-infra dumps:  python3 tools/perf/memdump.py <file.json>..."""
import json,sys,collections as C
def load(f):
    d=json.load(open(f)); ev=d['traceEvents'] if isinstance(d,dict) else d; names={e['pid']:e['args']['name'] for e in ev if e.get('name')=='process_name'}; out=C.defaultdict(C.Counter)
    for e in ev:
        if e.get('ph')!='v': continue
        D=e['args']['dumps']; p=e['pid']
        t=D.get('process_totals') or {}
        for k in('resident_set_bytes','private_footprint_bytes'):
            if k in t: out[p]['= '+k]=max(out[p]['= '+k],int(t[k],16)/1048576)
        for n,a in (D.get('allocators') or {}).items():
            s=(a.get('attrs') or {}).get('size') or (a.get('attrs') or {}).get('allocated_objects_size')
            if s and s.get('units')=='bytes' and n.count('/')<=2 and '0x' not in n: out[p][n]=max(out[p][n],int(s['value'],16)/1048576)
    return names,out
F=[(f.split('/')[-1],)+load(f) for f in sys.argv[1:]]; T=[]
for f,names,out in F:
    r=[p for p in out if 'enderer' in names.get(p,'')] or sorted(out,key=lambda p:-out[p]['= resident_set_bytes'])[:1]; T.append((f,out[max(r,key=lambda p:out[p]['= resident_set_bytes'])]))
keys=sorted({k for _,c in T for k in c},key=lambda k:-max(c[k] for _,c in T))
print('allocator'.ljust(58),*[f[:22].rjust(24) for f,_ in T])
for k in keys[:45]: print(k[:56].ljust(58),*[f'{c[k]:24.1f}' for _,c in T])
