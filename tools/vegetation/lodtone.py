"""LOD tone gate (vegetation): mean crown colour (linear mean -> CIELAB) of lab captures l0mid/l1mid/l1far/impfar in <dir>,
   and the CIE76 delta-E across each LOD switch. Capture with shoot.ts (veglab: lod=0|1|imp, view=mid|far, wind=0)."""
import sys, numpy as np
from PIL import Image
def lin(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(float); t=a[:a.shape[0]//2+20]
    sky=t[:,:8].mean(1,keepdims=True); f=np.abs(t-sky).sum(-1)>40
    c=t[f]/255; c=np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4); return c.mean(0)
def lab(c):
    M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]); xyz=M@c/np.array([0.95047,1,1.08883])
    f=np.where(xyz>0.008856,np.cbrt(xyz),7.787*xyz+16/116); return np.array([116*f[1]-16,500*(f[0]-f[1]),200*(f[1]-f[2])])
S=sys.argv[1]; L={k:lab(lin(f'{S}/{k}.jpg')) for k in ['l0mid','l1mid','l1far','impfar']}
for k,v in L.items(): print(k, np.round(v,1))
print('dE LOD0->LOD1 (40 m): %.2f'%np.linalg.norm(L['l1mid']-L['l0mid']))
print('dE LOD1->impostor (150 m): %.2f'%np.linalg.norm(L['impfar']-L['l1far']))
