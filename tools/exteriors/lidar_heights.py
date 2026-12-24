"""1 m grid of the highest laser return over the Herald Square and Penn area, in game x/z: roof heights in metres, NAVD88.
  Source: the public USGS survey NY_NewYorkCity (EPT). Needs: pip install laspy lazrs numpy pyproj.  Run from the repo root:
    python3 tools/exteriors/lidar_heights.py [depth, default 11]   -> dsm.npz (top, low, X0, Z0) in the current folder"""
import json,urllib.request,io,sys,concurrent.futures as cf,numpy as np,laspy
from pyproj import Transformer
B='https://usgs-lidar-public.s3.amazonaws.com/NY_NewYorkCity/'
def get(p):
    for k in range(4):
        try: return urllib.request.urlopen(B+p,timeout=30).read()
        except Exception as e: err=e
    raise err
m=json.loads(get('ept.json')); b=m['bounds']; print('srs',m['srs'].get('horizontal'),'span',m['span'],'points',m['points'],'type',m['dataType'])
import os
X0,X1,Z0,Z1=map(int,os.environ.get("BOX","-960,-200,-1010,-590").split(",")) # BOX=x0,x1,z0,z1 for another area
import subprocess
cor=json.loads(subprocess.check_output(['npx','tsx','-e',f"import {{unproject}} from './src/shared/geo';console.log(JSON.stringify([[{X0},{Z0}],[{X1},{Z0}],[{X1},{Z1}],[{X0},{Z1}]].map(p=>unproject(p[0],p[1]))))"]).decode())
T=Transformer.from_crs(4326,3857,always_xy=True); c=np.array([T.transform(*p) for p in cor]); src=np.array([[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]],float)
A,res,_,_=np.linalg.lstsq(np.c_[c-c[0],np.ones(4)],src,rcond=None); print('affine fit residual m',np.abs(np.c_[c-c[0],np.ones(4)]@A-src).max())
lo,hi=c.min(0),c.max(0); H={}
def hier(k): H.update(json.loads(get(f'ept-hierarchy/{k}.json')))
hier('0-0-0-0'); keys=[]; st=['0-0-0-0']; DMAX=int(sys.argv[1]) if len(sys.argv)>1 else 11
def box(k):
    d,x,y,z=map(int,k.split('-')); w=(b[3]-b[0])/2**d; return b[0]+x*w,b[1]+y*w,w
while st:
    k=st.pop(); n=H.get(k)
    if n is None: continue
    if n==-1: hier(k); n=H.get(k,0)
    x,y,w=box(k)
    if x>hi[0] or x+w<lo[0] or y>hi[1] or y+w<lo[1]: continue
    # the area is a rotated box: test the node's corners in game coordinates too
    q=np.array([[x,y],[x+w,y],[x,y+w],[x+w,y+w]]); g=np.c_[q-c[0],np.ones(4)]@A
    if g[:,0].max()<X0 or g[:,0].min()>X1 or g[:,1].max()<Z0 or g[:,1].min()>Z1: continue
    if n>0: keys.append((k,n))
    d,i,j,l=map(int,k.split('-'))
    if d<DMAX: st+= [f'{d+1}-{2*i+a}-{2*j+e}-{2*l+f}' for a in(0,1) for e in(0,1) for f in(0,1)]
print('nodes',len(keys),'points',sum(n for _,n in keys)); 
if len(sys.argv)>2: sys.exit()
W,D=X1-X0,Z1-Z0; top=np.full((D,W),-1e9); low=np.full((D,W),1e9)
def load(k):
    p=laspy.read(io.BytesIO(get(f'ept-data/{k[0]}.laz'))); g=np.c_[np.asarray(p.x)-c[0][0],np.asarray(p.y)-c[0][1],np.ones(len(p.x))]@A
    return g,np.asarray(p.z),np.asarray(p.classification)
with cf.ThreadPoolExecutor(16) as ex:
    for g,z,cl in ex.map(load,keys):
        i=np.floor(g[:,0]-X0).astype(int); j=np.floor(g[:,1]-Z0).astype(int); ok=(i>=0)&(i<W)&(j>=0)&(j<D)&(cl!=7)&(cl!=18)&(z<500); np.maximum.at(top,(j[ok],i[ok]),z[ok]); np.minimum.at(low,(j[ok],i[ok]),z[ok])
np.savez_compressed('dsm.npz',top=top,low=low,X0=X0,Z0=Z0); print('filled',(top>-1e8).mean(),'z',low[low<1e8].min(),top.max())
