"""Where do the tall lofts step back? Median roof level (m over the street) 1, 4, 7, 10 and 14 m in from each side, from the laser grid.
  python3 tools/exteriors/garment_steps.py <folder with lid/dsm.npz (lidar_heights.py), joined.json (buildings [{id, h, mh, y, w, box}]) and rank.txt (herald_rank.ts)>"""
import sys
import json,numpy as np
from PIL import Image,ImageDraw
S=sys.argv[1].rstrip('/')+'/'
d=np.load(S+'lid/dsm.npz');top,low,X0,Z0=d['top'],d['low'],int(d['X0']),int(d['Z0']);H,W=top.shape
B={};[B.setdefault(b['id'],b) for b in json.load(open(S+'joined.json')) if b['mh']<3]
def m(w):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon([(w[i]-X0,w[i+1]-Z0) for i in range(0,len(w),2)],fill=255);return np.asarray(im)>0
allb=np.zeros((H,W),bool)
for b in B.values(): allb|=m(b['w'])
import re
ids=[int(l.split()[0]) for l in open(S+'rank.txt') if re.match(r'^\d+ [0-9.]+%',l)][:110]
n=0
for i in ids:
    b=B[i];
    if b['h']<60: continue
    k=m(b['w'])&(top>-1e8);x0,x1,z0,z1=b['box'];r=np.zeros((H,W),bool);r[max(0,z0-Z0-9):z1-Z0+9,max(0,x0-X0-9):x1-X0+9]=1;g=np.percentile(low[r&~allb&(low<1e8)],10) if (r&~allb&(low<1e8)).sum()>8 else None
    if g is None or k.sum()<50: print(i,'no data');continue
    zz,xx=np.nonzero(k);h=top[k]-g;out=[]
    for nm,dist in (('E',x1-X0-xx),('W',xx-(x0-X0)),('S',z1-Z0-zz),('N',zz-(z0-Z0))):
        out.append(nm+' '+'/'.join(str(int(np.median(h[(dist>=a)&(dist<a+2)]))) if ((dist>=a)&(dist<a+2)).sum()>4 else '-' for a in (1,4,7,10,14)))
    print(i,'game',b['h'],b['y'],'|',' '.join(out));n+=1
print(n)
