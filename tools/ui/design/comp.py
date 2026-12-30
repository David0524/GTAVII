import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
def L(p): return np.asarray(Image.open(p).convert('RGB'),float)
def pink(b,plain=None):
    k=np.minimum(b[...,0],b[...,2])-b[...,1]; a=np.clip((k-14)/62,0,1); a[k<10]=0; a[b[...,0]<120]=0
    if plain is not None:
        kp=np.minimum(plain[...,0],plain[...,2])-plain[...,1]; a[(k-kp)<12]=0
    return a
def save(a,p): Image.fromarray(np.clip(a,0,255).astype('uint8')).save(p)
def map1():
    b=L('out/map1.png'); m=np.asarray(Image.open('out/map1_mask.png').convert('RGBA'),float)[...,3]/255
    if m.shape!=b.shape[:2]: b=np.asarray(Image.open('out/map1.png').convert('RGB').resize((1920,1080),Image.LANCZOS),float)
    lum=b.mean(-1); s=np.clip(lum/np.percentile(lum[m>.9],60),.72,1.06)[...,None]; save(b,'out/map1c.png'); Image.fromarray(np.dstack([np.clip(np.array([255,190,20.])*s*np.ones(b.shape),0,255),m*255]).astype('uint8'),'RGBA').save('out/map1line.png')
def hud1():
    p=L('p1/hud.png'); b=L('p1/hud_mline.png'); a=pink(b,p)[...,None]; lum=gaussian_filter(p.mean(-1),6); s=np.clip(.55+lum/170,.6,1.0)[...,None]; save(b*(1-a)+np.array([255,190,20.])*s*a,'out/hud1_bg.png')
def typed(bg,maskf,out,items,font='gloock-400'):
    b=L(maskf); p=L(bg); a=pink(b,p); im=Image.new('RGBA',(1920,1080),(0,0,0,0)); 
    for s,sz,x,y,tr,col in items:
        f=ImageFont.truetype(f'ttf/{font}.ttf',sz); 
        for ch in s: d=Image.new('RGBA',im.size,(0,0,0,0)); ImageDraw.Draw(d).text((x,y),ch,font=f,fill=col); im.alpha_composite(d); x+=f.getlength(ch)+tr*sz
    t=np.asarray(im,float); ta=(t[...,3]/255*a)[...,None]; save(p*(1-ta)+t[...,:3]*ta,out)
def title2():
    p=L('p1/bway.png'); yy,xx=np.mgrid[0:1080,0:1920]
    g=np.exp(-(((xx-420)/620.)**2+((yy-830)/230.)**2)); g*=np.clip((yy-640)/60,0,1); p=p*(1+g[...,None]*np.array([1.5,.95,.55]))+g[...,None]*np.array([16,8,3])
    im=Image.fromarray(np.clip(p,0,255).astype('uint8')).convert('RGBA'); m=Image.open('out/marq.png').convert('RGBA').resize((1920,1080)); a=np.asarray(m,float); e=np.clip(a[...,:3]*a[...,3:]/255-150,0,255); gl=np.dstack([gaussian_filter(e[...,i],34) for i in range(3)])
    im.alpha_composite(m); save(np.asarray(im.convert('RGB'),float)+gl*np.array([.9,.6,.4]),'out/title2_bg.png')
def shop1():
    b=L('out/shop1.png'); m=np.asarray(Image.open('out/shop1_mask.png').convert('RGBA'),float)[...,3]/255; lum=b.max(-1); s=np.clip(lum/np.percentile(lum[m>.95],70),.35,1.05)[...,None]
    save(b*(1-m[...,None])+np.array([255,190,20.])*s*m[...,None],'out/shop1c.png')
def mini1():
    b=L('out/mini1.png'); a=np.clip((b[...,0]-b[...,2]-35)/40,0,1)*np.clip((b[...,0]-190)/30,0,1); a=gaussian_filter(a,.6)[...,None]; save(b*(1-a)+np.array([255,190,20.])*a,'out/mini1c.png')
def ground_dist(cam):
    import json; c=json.load(open(cam)); V=np.array(c['view']).reshape(4,4).T; P=np.array(c['proj']).reshape(4,4).T; yy,xx=np.mgrid[0:1080,0:1920]
    d=np.dstack([((xx+.5)/960-1)/P[0,0],(1-(yy+.5)/540)/P[1,1],-np.ones(xx.shape)])@V[:3,:3]   # rows of the view's rotation turn camera rays into world rays
    dy=d[...,1]; t=np.where(dy<-1e-4,(c['p'][1]+.05)/np.maximum(-dy,1e-4),1e4); return t*np.hypot(d[...,0],d[...,2]), c['p'][0]+t*d[...,0], c['p'][2]+t*d[...,2]
def paint(base,a,road,x,z,near=0,far=0,dist=None):
    'old road paint: the asphalt shows through where wheels and years have been. base: picture with the test shape; road: the bare road where known'
    rng=np.random.default_rng(4); N=1024; n=rng.normal(size=(N,N)); f1=gaussian_filter(n,1.1,mode='wrap'); f1/=f1.std(); f2=gaussian_filter(n[::-1],7,mode='wrap'); f2/=f2.std()
    ix=(x*22).astype(int)%N; iz=(z*22).astype(int)%N; g=f1[iz,ix]*.55+f2[iz,ix]*.75; fade_n=np.clip(1.25-(dist if dist is not None else 30)/90.,.15,1)
    wear=np.clip((g*fade_n-.75)/.55,0,1)*.8; lum=road.mean(-1); loc=lum/np.maximum(gaussian_filter(lum,9),1); lit=np.clip(gaussian_filter(lum,14)/105,.42,1.05)
    k=(1-wear)*a
    if dist is not None and far: k=k*np.clip((dist-near)/(far-near),0,1)
    k=(k*.94)[...,None]; col=np.array([250,184,24.])*(lit*np.clip(loc,.72,1.15))[...,None]; return road*(1-k)+col*k
def hud1w():
    p=L('p1/hud.png'); b=L('p1/hud_mline.png'); a=pink(b,p); d,x,z=ground_dist('p1/hud_cam.json'); print('distance on the line',np.percentile(d[a>.5],[2,20,50,80])); out=paint(b,a,p,x,z,9,24,d); m=(a>0)[...,None]; save(np.where(m,out,p),'out/hud1w_bg.png')
def newsprint():
    'what is printed on newsprint: fibers, ink that did not take everywhere, the other side showing through, one fold'
    p=L('out/paper_flat.png'); h,w=p.shape[:2]; rng=np.random.default_rng(2); f=lambda s:(lambda q:q/q.std())(gaussian_filter(rng.normal(size=(h,w)),s))
    fib=f((.5,2.4))*.5+f((2.2,.5))*.5; blot=f(28); dark=1-p.mean(-1)/255; ink=dark>.5
    back=np.asarray(Image.fromarray(p.astype('uint8')).transpose(Image.FLIP_LEFT_RIGHT).filter(ImageFilter.GaussianBlur(3)).convert('L'),float)/255
    o=p*(1+fib*.012+blot*.010)[...,None]*(1-(1-back)*.05*(~ink))[...,None]; o+=((np.clip(f(.7)-1.15,0,1)*70)*ink)[...,None]
    yy=np.arange(h)[:,None]; fold=np.exp(-((yy-520)/3.)**2)*-16+np.exp(-((yy-526)/5.)**2)*9+np.clip((yy-520)/600.,0,1)*-9; o+=fold[...,None]; o*=np.array([1,.985,.945]); save(o,'out/paper.png')
def onmat(src,out,pts,w,dark=1.0,tint=(1,1,1),wear=True):
    'the line at its full yellow, with the light and the grain of what it is painted on'
    b=np.asarray(Image.open(src).convert('RGB').resize((1920,1080),Image.LANCZOS),float); from shapely.geometry import LineString; im=Image.new('L',(3840,2160)); d=ImageDraw.Draw(im); d.polygon([(x*2,y*2) for x,y in LineString(pts).buffer(w/2,cap_style='flat',quad_segs=32).exterior.coords],fill=255); [d.polygon([(x*2,y*2) for x,y in r.coords],fill=0) for r in LineString(pts).buffer(w/2,cap_style='flat',quad_segs=32).interiors]; m=np.asarray(im.resize((1920,1080),Image.LANCZOS),float)/255
    lum=b.mean(-1); ref=gaussian_filter(lum,16); g=np.clip(lum/np.maximum(ref,3),.55,1.35); g=1+(g-1)*.55
    rng=np.random.default_rng(5); n=gaussian_filter(rng.normal(size=lum.shape),1.3); n/=n.std(); n2=gaussian_filter(rng.normal(size=lum.shape),16); n2/=n2.std(); k=1-np.clip((n*.55+n2*.8-1.75)/.4,0,1)*.85 if wear else 1
    base=b*dark*np.array(tint); a=(m*k)[...,None]; save(base*(1-a)+np.array([255,190,20.])*g[...,None]*a,out)
def curve(*seg):
    p=[]
    for q in seg:
        if len(q)==2: p.append(q)
        else: cx,cy,r,a0,a1=q; p+=[(cx+r*np.cos(np.radians(a0+(a1-a0)*i/60)),cy+r*np.sin(np.radians(a0+(a1-a0)*i/60))) for i in range(61)]
    return p
def pages():
    onmat('out/mat_asphalt.png','out/bg_settings.png',[(130,-60),(130,1140)],44,.62)
    onmat('out/mat_brick.png','out/bg_saves.png',curve((150,-60),(290,860,140,180,90),(2000,1000)),44,.9)
    onmat('out/mat_brick0.png','out/bg_paper.png',curve((130,-60),(250,890,120,180,90),(760,1010)),44,.62)
    dx,dy,rr=470,560,364+4; onmat('out/mat_phone.png','out/bg_phone.png',curve((-60,dy+rr),(dx,dy,rr,90,-250)),30,1.0,wear=False)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
