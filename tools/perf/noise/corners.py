import json,re,sys  # python3 corners.py <folder with shaders-low.json and shaders-high.json, written by collectShaders.js>
for q in ('low','high'):
    rows={}
    for x in json.load(open(f'{sys.argv[1]}/shaders-{q}.json')):
        if x['shadow']: continue
        e=x['fs']; i=e.index('void main'); pre,body=e[:i],e[i:]
        F={m.group(2):m.group(3) for m in re.finditer(r'(?:^|\n)\s*(?:highp\s+)?(\w+)\s+(fn\d+)\s*\([^;{]*\)\s*\{([\s\S]*?)\n\}',pre)}
        # a noise function mixes 8 (3D) or 4 (2D) corners: it calls one hash helper that often and another gradient helper that often
        cor={}
        for n,b in F.items():
            c={k:len(re.findall(r'\b'+k+r'\s*\(',b)) for k in F if k!=n}; v=[t for t in c.values() if t in(8,4,9)]
            if sum(1 for t in c.values() if t==8)>=2: cor[n]=8
            elif sum(1 for t in c.values() if t==4)>=2: cor[n]=4
        def corners(s,d=0): return 0 if d>5 else sum(cor[k]*len(re.findall(r'\b'+k+r'\s*\(',s)) if k in cor else corners(F[k],d+1)*len(re.findall(r'\b'+k+r'\s*\(',s)) for k in F if re.search(r'\b'+k+r'\s*\(',s))
        hf=[k for k,b in F.items() if '747796405' in b]; h=body.count('747796405')+sum(len(re.findall(r'\b'+k+r'\s*\(',body)) for k in hf); s=len(re.findall(r'fract\(\s*\(*\s*sin\(',body)); n=corners(body)
        nm=x['names'][0]; key=(nm.split('/')[-1],n,h,s)
        r=rows.setdefault(key,[0,x['names'][:3],x['mat']]); r[0]+=x['n']
    print('==',q,'\n| noise corners a pixel | plain hashes | drawn by |\n|---|---|---|')
    for (k,n,h,s),r in sorted(rows.items(),key=lambda t:-(t[0][1]*2+t[0][2]+t[0][3]))[:26]:
        if n+h+s: print(f"| {n} | {h+s} | {', '.join(r[1])[:80]} ({r[2][:34]}) |")
