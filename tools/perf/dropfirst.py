"""pair.ts runs up to 12-30 read the first frame of each block as the main thread alone: the frame comparison again without those frames. python3 tools/perf/dropfirst.py <pair.ts json>..."""
import json,glob,os,random,sys
from statistics import median as m
random.seed(7)
def cmp(a,b):
  r=[y/x for x,y in zip(a,b)]; bs=sorted(m(random.choices(r,k=len(r))) for _ in range(1000)); p=lambda x:f"{(x-1)*100:+.1f}"
  return f"{p(m(r))} ({p(bs[25])} to {p(bs[975])})"
for f in sys.argv[1:]:
  try: d=json.load(open(f))
  except Exception as e: print(f,e); continue
  if 'raw' not in d or not d['raw'][0]['real']: continue
  R=d['raw']; nb=len(R[0]['pix']); n=len(R[0]['real']); seg=n//nb
  first=m(x['ms'] for i,x in enumerate(R[0]['real']) if i%seg==0); rest=m(x['ms'] for i,x in enumerate(R[0]['real']) if i%seg)
  print(f"== {os.path.basename(f)} {d['tier']} seg {seg} blocks {nb}; first frame of a block {first:.0f} ms, the others {rest:.0f}")
  for s in range(1,len(R)):
    for nm,fl in (('all',lambda x:True),('day',lambda x:not x['night']),('night',lambda x:x['night'])):
      def g(drop): 
        ix=[i for i in range(n) if fl(R[0]['real'][i]) and not(drop and i%seg==0)]
        return [R[0]['real'][i]['ms'] for i in ix],[R[s]['real'][i]['ms'] for i in ix]
      a,b=g(False)
      if not a: continue
      print(f"   side {s} {d['sides'][s][-46:]:46} {nm:5} was {cmp(a,b):26} now {cmp(*g(True))}")
