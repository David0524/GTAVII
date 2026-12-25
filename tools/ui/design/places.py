import json,re,math,itertools
S=json.load(open('int/public/data/streets.json')); L={}
for s in S:
    p=s['p']; L.setdefault(s['n'],[]).append([(p[i],p[i+1]) for i in range(0,len(p),2)])
def cross(a,b):
    best=(1e9,None)
    for A in L[a]:
        for B in L[b]:
            for (p,q) in zip(A,A[1:]):
                for t in range(11):
                    x=p[0]+(q[0]-p[0])*t/10; z=p[1]+(q[1]-p[1])*t/10
                    for (u,v) in zip(B,B[1:]):
                        dx,dz=v[0]-u[0],v[1]-u[1]; k=max(0,min(1,((x-u[0])*dx+(z-u[1])*dz)/(dx*dx+dz*dz+1e-9))); d=math.hypot(x-u[0]-k*dx,z-u[1]-k*dz)
                        if d<best[0]: best=(d,(round(x),round(z)))
    return best
def norm(s):
    s=s.strip(); m=re.match(r'([WE])\.? (\d+)(st|nd|rd|th) St',s)
    if m: return {'W':'West','E':'East'}[m[1]]+f' {m[2]}{m[3]} Street'
    m=re.match(r'(\d+)(st|nd|rd|th) Ave',s)
    if m: return f'{m[1]}{m[2]} Avenue'
    return {'Fifth Ave':'5th Avenue','Madison Ave':'Madison Avenue'}.get(s,s)
if __name__=='__main__':
    d=json.load(open('shops.json')); 
    print(json.dumps(d,ensure_ascii=False)[:300])
    rows=d if isinstance(d,list) else next(v for v in d.values() if isinstance(v,list))
    for r in rows:
        at=r.get('at',''); 
        try: c=cross(*[norm(x) for x in at.split('&')][:2])
        except Exception as e: c=('?',repr(e)[:40])
        print(r.get('name'),'|',r.get('note'),'|',at,c)
