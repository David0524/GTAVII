from key import *
from PIL import ImageDraw
b=np.asarray(Image.open('f1/title-dusk_mline.png').convert('RGB'),float)
# pinkness: the test color comes out as (255,168,250)
k=np.minimum(b[...,0],b[...,2])-b[...,1]; a=np.clip((k-14)/62,0,1); a[k<10]=0; a[b[...,0]<120]=0
X=np.arange(1920)[None,:]
# right of the crossing the line leaves the street: fill the road back in, column by column
fill=b.copy(); m=a>0
from scipy.ndimage import binary_dilation, gaussian_filter
mm=binary_dilation(m,iterations=3)
rng=np.random.default_rng(1)
for x in range(0,1920):
    ys=np.where(mm[:,x])[0]
    if not len(ys): continue
    runs=np.split(ys,np.where(np.diff(ys)>1)[0]+1)
    for r in runs:
        t,bm=r[0],r[-1]; A=np.array([52.,60,66]); B=np.array([40.,46,52]); f=np.linspace(0,1,len(r))[:,None]; fill[r,x]=A*(1-f)+B*f
g=gaussian_filter(rng.normal(0,1,fill.shape[:2]),1.2)*9; fill[mm]+=g[mm][:,None]
cut=1010; w=np.clip((X-cut)/1.0,0,1)[...,None]   # hard hand-over, hidden under the drawn line
keep=a[...,None]*(1-w)
Y=np.array([255.,190,20])
unk=np.where(mm[...,None],fill,b)
import comp
yy,xx=np.mgrid[0:1080,0:1920]; out=comp.paint(b,keep[...,0],unk,xx/34.+yy/60.,yy/13.,dist=np.full(xx.shape,34.))
Image.fromarray(np.clip(out,0,255).astype('uint8')).save('out/title1_bg.png')
# where is the line at the hand-over?
for x in (940,980,1000,1010,1050): ys=np.where(a[:,x]>.5)[0]; print(x,ys.min(),ys.max())
# leaves in front stay in front of the drawn line: save them as a cut-out for later
# the drawn line starts under the leaves: leaves (greener than red and blue) go on top of it
R,G,B_=[gaussian_filter(b[...,i],.6) for i in range(3)]
lf=((G>R*1.03)&(G>B_*1.12)&(X<1062)).astype(float); lf[:640]=0; lf=binary_dilation(lf>0,iterations=1).astype(float); lf=gaussian_filter(lf,.6)
rgba=np.dstack([np.clip(out,0,255),lf*255]).astype('uint8'); Image.fromarray(rgba,'RGBA').save('out/title1_leaves.png')
