# Herald: interiors' generic shops behind our fronts leave the index (bit 16 of the unit flags, field 11); story rooms (field 13) stay.
import json
hb=json.load(open('docs/exteriors/herald_bays.json'));ids=set(hb['noShops'])|{f['building'] for f in hb['fronts']}|{i for l in hb['towerParts'].values() for i in l}|{5490,5491}
p='public/data/interiors/index.json'  # run from the repository root, after interiors' index is in place;d=json.load(open(p));n=0
for b in d['b']:
  if b[0] in ids and len(b)>14:
    for u in b[14]:
      if not u[11]&16 and not u[13]: u[11]|=16;n+=1
json.dump(d,open(p,'w'),separators=(',',':'));print('gone',n)
