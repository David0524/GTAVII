import json,statistics as s,random,os,sys
def ci(q):
    if not q: return 'none'
    random.seed(1); bs=sorted(s.median(random.choices(q,k=len(q))) for _ in range(1000)); return '%+.1f (%.1f to %.1f)'%tuple((v-1)*100 for v in (s.median(q),bs[25],bs[975]))
L=lambda n:json.load(open('/tmp/claude-0/s/934102228163/scratchpad/res/'+n+'.json'))
def spots(f,seg,names,pairs):
    if not os.path.exists('/tmp/claude-0/s/934102228163/scratchpad/res/'+f+'.json'): print(f,'missing'); return
    d=L(f); r=d['raw']; n=len(r[0]['real']); print('==',f,d['sides'])
    for a,b in pairs:
        A,B=r[a]['main'],r[b]['main']
        for sp,nm in enumerate(names):
            ix=[k for k in range(n) if (k//seg)%len(names)==sp]
            ms=lambda o:[x for x in o if (x['k']//100//seg)%len(names)==sp]
            g=lambda o:{}
            ma,mb=[s.median(x['cpu'] for x in ms(o)) for o in (A,B)] if ms(A) else (0,0)
            print(f'  {b} vs {a} {nm}: frame',ci([r[b]['real'][k]['ms']/r[a]['real'][k]['ms'] for k in ix]),*[round(s.median(r[i]['real'][k]['ms'] for k in ix)) for i in (a,b)],f'main {ma:.1f}->{mb:.1f}')
def walk(f,pairs):
    if not os.path.exists('/tmp/claude-0/s/934102228163/scratchpad/res/'+f+'.json'): print(f,'missing'); return
    d=L(f); r=d['raw']; w=d['strolls']; print('==',f,d['sides'])
    for a,b in pairs: print(f'  {b} vs {a}: frame',ci([y['ms']/x['ms'] for x,y in zip(r[a]['real'],r[b]['real'])]),'main',ci([s.median(y['f'])/s.median(x['f']) for x,y in zip(w[a],w[b])]))
