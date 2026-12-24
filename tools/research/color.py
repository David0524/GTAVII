"""Wall color as a ratio to a known surface in the same picture: linear light, median of each patch. Never raw pixel values.
  python3 tools/research/color.py grid <picture>                                     the picture with a grid of tenths, to read positions from
  python3 tools/research/color.py ratio <picture> <wall x0,y0,x1,y1> <reference x0,y0,x1,y1>     positions as fractions 0..1
  python3 tools/research/color.py batch tools/research/color_east.txt <sheet.png>    all patches of a list; look at the sheet: every patch must show wall only
The list names pictures inside public landmark reports (data/raw/research/lpc/img/<report>/, made with pdfimages -all; never committed).
Wall and reference must stand in the same light (both sun or both shade) and face the same way as far as possible."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
if sys.argv[1] == 'batch':
    tiles=[]
    for l in open(sys.argv[2]):
        l=l.strip()
        if not l or l[0]=='#': continue
        n,f,ps=l.split('|');im=Image.open('data/raw/research/lpc/img/'+f).convert('RGB');W,H=im.size;a=np.asarray(im)/255.;lin=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);ref=None;out=[]
        for p in ps.split(';'):
            k,b=p.split('=');x0,y0,x1,y1=map(float,b.split(','));B=(int(x0*W),int(y0*H),int(x1*W),int(y1*H))
            q=lin[B[1]:B[3],B[0]:B[2]].reshape(-1,3);m=np.median(q,0);r=np.asarray(im)[B[1]:B[3],B[0]:B[2]];blow=(r>=250).any(2).mean()
            t=im.crop(B);t=t.resize((150,int(150*t.height/max(1,t.width))) if t.width>t.height else (int(150*t.width/t.height),150));c=Image.new('RGB',(330,170),'white');c.paste(t,(0,18));ImageDraw.Draw(c).text((0,2),f'{n} {f[-9:]} {k}',fill='black');ImageDraw.Draw(c).rectangle([160,18,320,160],fill=tuple(int(v) for v in np.median(r.reshape(-1,3),0)));tiles.append(c)
            if ref is None: ref=m
            else: out.append(f"{k}: {' '.join('%.2f'%v for v in m/ref)} (light {(m@[.2126,.7152,.0722])/(ref@[.2126,.7152,.0722]):.2f}, r/b {(m[0]/m[2])/(ref[0]/ref[2]):.2f}, sd {q.std(0).mean()/m.mean():.2f})"+(' BLOWN' if blow>.05 else ''))
        print(n,f,'|','; '.join(out))
    c=5;o=Image.new('RGB',(330*c,172*(-(-len(tiles)//c))),'white')
    for i,t in enumerate(tiles):o.paste(t,(330*(i%c),172*(i//c)))
    o.save(sys.argv[3])
    sys.exit()
im = Image.open(sys.argv[2]).convert('RGB'); W, H = im.size
if sys.argv[1] == 'grid':
    d = ImageDraw.Draw(im)
    for k in range(1, 10):
        d.line([(W * k / 10, 0), (W * k / 10, H)], fill=(255, 0, 0)); d.line([(0, H * k / 10), (W, H * k / 10)], fill=(255, 0, 0)); d.text((W * k / 10 + 2, 2), f'.{k}', fill='yellow'); d.text((2, H * k / 10 + 2), f'.{k}', fill='yellow')
    f = os.path.splitext(sys.argv[2])[0] + '_grid.png'; im.save(f); print(f, im.size); sys.exit()
a = np.asarray(im) / 255.0; lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def patch(s):
    x0, y0, x1, y1 = map(float, s.split(',')); p = lin[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)].reshape(-1, 3); r = np.asarray(im)[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
    if (r >= 250).any(axis=2).mean() > .05: print('  careful: patch', s, 'is partly blown out')
    if (r.max(axis=2) < 25).mean() > .3: print('  careful: patch', s, 'is nearly black')
    return np.median(p, axis=0), p.std(axis=0).mean() / max(1e-6, p.mean())
w, ws = patch(sys.argv[3]); r, rs = patch(sys.argv[4])
print('wall / reference (linear R G B):', ' '.join(f'{v:.2f}' for v in w / r), f'  unevenness wall {ws:.2f} reference {rs:.2f}')
