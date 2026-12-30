# the line as road paint on the wet street: a 21 cm stripe in the picture's own perspective, dulled and lit by what the asphalt shows
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G
im=np.asarray(Image.open('rain.jpg').convert('RGB'))/255.; H,W=im.shape[:2]; HZ,CAM=592.,1.6
def bez(p,q,r,s,n=160): t=np.linspace(0,1,n)[:,None]; u=1-t; return u**3*np.array(p)+3*u*u*t*np.array(q)+3*u*t*t*np.array(r)+t**3*np.array(s)
P=np.r_[bez((973,662),(962,712),(800,722),(735,776)),bez((735,776),(668,832),(740,880),(890,880))[1:],[(x,880) for x in range(893,1012,3)]]
w=(P[:,1]-HZ)/CAM*.27*(1+np.linspace(0,.0,len(P)))
T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]
# seen flat along the road a cross stripe is foreshortened: width shrinks where the line runs sideways
asp=np.abs(N[:,0])+(1-np.abs(N[:,0]))*.42; k=np.clip((np.arange(len(P))-190)/(len(P)-215),0,1); k=k*k*(3-2*k); w=np.maximum(w*asp,5)*(1-k)+45*k
m=Image.new('L',(W*2,H*2)); d=ImageDraw.Draw(m); L=(P+N*w[:,None]/2)*2; R=(P-N*w[:,None]/2)*2; d.polygon([tuple(a) for a in L]+[tuple(a) for a in R[::-1]],fill=255); m=np.asarray(m.resize((W,H),3))/255.
l=im.mean(2); loc=G(l,30); det=(l-G(l,5)); rng=np.random.default_rng(5); n=G(rng.normal(size=(H,W)),(1.0,2.6)); n/=n.std(); big=G(rng.normal(size=(H,W)),(9,24)); big/=big.std()
yy,xx=np.mgrid[:H,:W]; lift=np.clip((xx-800)/170.,0,1)*(yy>830)   # toward the bend the paint turns into the clean line
worn=1/(1+np.exp(-4*(n*.8+big*1.1-1.35))); a=m*(1-worn*.8*(1-lift)); Y=np.array([255,190,20])/255.
lit=np.clip(.20+1.25*loc**1.3,.2,.75)[...,None]; paint=(Y**2.2*lit)**(1/2.2)+det[...,None]*1.4+np.clip(loc-.24,0,1)[...,None]*.5; paint=paint*(1-lift[...,None])+Y*lift[...,None]
Image.fromarray((np.clip(im*(1-a[...,None])+paint*a[...,None],0,1)*255).astype('uint8')).save('proto/a/title_rain.jpg',quality=92)
