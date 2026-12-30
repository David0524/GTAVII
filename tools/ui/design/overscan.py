# the wide pictures: same recipe as the 16:9 ones, with a margin of 320 and 180 round the old frame
import sys; sys.path.insert(0,'.')
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
import glob; O='out/o/'; L=lambda f:np.asarray(Image.open(O+f).convert('RGB'),float)
f=L('shop_full.png'); e=L('shop_empty.png'); m=np.asarray(Image.open(O+'shop_dishes_mask.png').convert('RGBA'),float)[...,3]
r=gaussian_filter(np.clip((f.mean(-1)+4)/(e.mean(-1)+4),0,1),2); sh=np.clip((1-r)*1.15-.03,0,.85)*(m<200)
Image.fromarray(f.astype('uint8')).save('proto/a/shop.jpg',quality=92)
Image.fromarray(np.dstack([np.zeros(f.shape),sh*255]).astype('uint8'),'RGBA').save('proto/a/shadow.webp',quality=85)
Image.fromarray(np.dstack([f,m]).astype('uint8'),'RGBA').save('proto/a/dishes.webp',quality=90)
a=L('mapn.png')/255; old=np.asarray(Image.open('map0.jpg').convert('RGB'))/255.   # the clean 16:9 map had one grade on top; match it
c=a[180:1260,320:2240]; print('grade diff',np.abs(c-old).mean(), c.mean((0,1)), old.mean((0,1)))
l=a.max(2,keepdims=True); a=a*np.where(l>.28,.28+(l-.28)*.62,l)/np.maximum(l,1e-3)
k=Image.new('L',(2560,1440)); d=ImageDraw.Draw(k)
for x0,y0,x1,y1 in ((235,18,525,95),(140,172,350,245),(280,375,570,450),(520,528,740,605),(1155,248,1395,320),(330,265,900,460),(1030,85,1530,260)): d.rounded_rectangle((x0+306,y0+170,x1+334,y1+190),30,fill=255)
k=np.asarray(k.filter(ImageFilter.GaussianBlur(26)))/255.
Image.fromarray((np.clip(a*(1-.55*k[...,None]),0,1)*255).astype('uint8')).save('proto/a/map.jpg',quality=90)
