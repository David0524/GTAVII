import json,sys,collections
p=json.load(open(sys.argv[1])); nodes={n['id']:n for n in p['nodes']}
dt=p['timeDeltas']; samples=p['samples']
selfms=collections.Counter(); 
parent={}
for n in p['nodes']:
  for c in n.get('children',[]): parent[c]=n['id']
incl=collections.Counter()
for sid,d in zip(samples,dt):
  ms=d/1000; n=nodes[sid]; cf=n['callFrame']
  selfms[(cf['functionName'] or '(anon)', cf['url'].split('/')[-1], cf['lineNumber'])]+=ms
  seen=set(); x=sid
  while x in nodes:
    cf=nodes[x]['callFrame']; k=(cf['functionName'] or '(anon)', cf['url'].split('/')[-1])
    if k not in seen: incl[k]+=ms; seen.add(k)
    x=parent.get(x)
tot=sum(d for d in dt)/1000
print('total ms',round(tot))
print('-- self top'); [print(round(v),k) for k,v in selfms.most_common(25)]
print('-- inclusive top'); [print(round(v),k) for k,v in incl.most_common(45)]
