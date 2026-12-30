# pages built from CC0 scans: the scan's own relief lit by one lamp, painted in the page color, the line painted on top and worn where the relief stands proud
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G
W,H=1920,1080
hexc=lambda h:(np.array([int(h[i:i+2],16) for i in (1,3,5)])/255)**2.2
def scan(id,size):
    o={}
    for k in ('Color','NormalGL','Displacement','Roughness'):
        im=Image.open(f'scans/{id}/{id}_1K-JPG_{k}.jpg').convert('RGB').resize((size,size),3); a=np.asarray(im)/255.; o[k]=np.tile(a,(H//size+2,W//size+2,1))[:H,:W]
    return o
def path(pts):
    m=Image.new('L',(W*2,H*2)); d=ImageDraw.Draw(m); p=[(x*2,y*2) for x,y in pts]; d.line(p,fill=255,width=88,joint='curve')
    return np.asarray(m.resize((W,H),3))/255.
def corner(x,yb,r=140): return [(x,-60),(x,yb-r)]+[(x+r-r*np.cos(t),yb-r+r*np.sin(t)) for t in np.linspace(0,np.pi/2,40)]+[(2000,yb)]
def plate(id,size,color,out,line=None,lamp=(300,60,620),amb=.42,rel=1.,var=.35,wear=.5,gloss=.25,box=None):
    s=scan(id,size); n=s['NormalGL']*2-1; n[...,:2]*=rel; n/=np.linalg.norm(n,axis=2,keepdims=True)
    y,x=np.mgrid[:H,:W].astype(float); L=np.stack([lamp[0]-x,-(lamp[1]-y),np.full_like(x,lamp[2])],2); d=np.linalg.norm(L,axis=2); L/=d[...,None]
    dif=np.clip((n*L).sum(2),0,1); fall=1/(1+(d/1500)**2); h=L+np.array([0,0,1]); h/=np.linalg.norm(h,axis=2,keepdims=True)
    sp=np.clip((n*h).sum(2),0,1)**38*(1-s['Roughness'][...,0])*gloss
    lum=s['Color'].mean(2)**2.2; lum=lum/lum.mean(); hh=s['Displacement'][...,0]; det=hh-G(hh,14); det/=det.std()+1e-6
    base=hexc(color)*((1-var)+var*np.clip(lum,.2,2.4))[...,None]
    if line is not None:
        m=line; r=np.random.default_rng(4); big=G(r.normal(size=(H,W)),46); big/=big.std(); worn=1/(1+np.exp(-5*(det*.8+big*.9-2.6+wear)))
        a=(m*(1-worn*.8))[...,None]; base=base*(1-a)+hexc('#ffbe14')*(.86+.14*np.clip(lum,.3,1.5))[...,None]*a*1.0
        amb2=amb+m*.34
    else: amb2=amb
    lit=amb2+1.5*dif*fall
    if line is not None: lit=lit*(1-m)+m*np.clip(.62+.42*lit/1.5,0,1.04)
    c=base*lit[...,None]+(sp*fall*(1 if line is None else 1-m*.7))[...,None]*.42
    mx=c.max(2,keepdims=True); c=np.where(mx>1,c/mx,c)
    im=(np.clip(c,0,1)**(1/2.2)*255).astype('uint8'); Image.fromarray(im).save(out)
if __name__=='__main__':
    plate('Asphalt025C',1500,'#16253e','out/sc_settings.png',path([(130,-60),(130,1140)]),rel=4.2,var=1.0,wear=1.2,gloss=.22)
    plate('Bricks097',980,'#13393f','out/sc_saves.png',path(corner(150,1000)),rel=1.1,var=.2,wear=.8,gloss=.35)
    plate('Concrete031',900,'#5e1c25','out/sc_garage.png',rel=1.2,var=.3,lamp=(1950,120,560))
    # the map as a folded sheet: tried, for the comparison
    im=np.asarray(Image.open('out/ui_map1.png').convert('RGB').resize((W,H)))/255.; p=scan('Paper001',700); y,x=np.mgrid[:H,:W].astype(float); sh=np.ones((H,W))
    for k,(c,ax) in enumerate([(480,x),(960,x),(1440,x),(540,y)]): t=(ax-c); sh+=(-1)**k*.20*np.sign(t)*np.exp(-np.abs(t)/130); sh+=.30*np.exp(-(t/1.6)**2)
    n=p['NormalGL']*2-1; sh+=(n[...,0]-n[...,0].mean())*1.6
    Image.fromarray((np.clip(im**1*sh[...,None],0,1)*255).astype('uint8')).save('out/sc_map.png')
