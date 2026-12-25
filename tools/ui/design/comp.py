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
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
