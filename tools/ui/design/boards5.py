import numpy as np
from PIL import Image
B='<meta charset=utf-8><link rel=stylesheet href=base.css><style>html,body{width:%dpx;height:%dpx;background:#0c0f15}.t{position:absolute;font:52px/1 Sp;color:#fff1d8;white-space:nowrap}.n{position:absolute;font:28px/1.35 He;color:#d9cfba}.f{position:absolute;overflow:hidden}.f img{position:absolute}</style>'
def P(x,y,w,h,src,iw,ox=0,oy=0): return f'<div class=f style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"><img src="../out/{src}.png" style="width:{iw}px;left:{-ox}px;top:{-oy}px"></div>'
T=lambda x,y,s,c='#fff1d8':f'<div class=t style="left:{x}px;top:{y}px;color:{c}">{s}</div>'
N=lambda x,y,s,w=1200:f'<div class=n style="left:{x}px;top:{y}px;width:{w}px">{s}</div>'
# materials
b=T(40,44,'Plain')+T(1330,44,'Painted on something real')
v=[('settings','Yes, quietly. Road asphalt'),('saves','Yes. Painted brick'),('garage','Yes, only on the color side. Painted concrete'),('map','No. Folds cut through the names')]
for i,(k,t) in enumerate(v):
    y=120+i*800; b+=P(40,y,1250,703,'p_'+k,1250)+P(1330,y,1250,703,'m_'+k,1250)+N(1330,y+718,t,1250)
open('ui/b_mat.html','w').write(B%(2620,3340)+b)
# letters: real pixels, not scaled
b=''
for i,(k,t,c) in enumerate([('heros','TeX Gyre Heros (now)','Neutral, and close to the subway’s signs'),('franklin','Libre Franklin','American newspaper and shop letter of the time. My pick'),('atkinson','Atkinson Hyperlegible','Easiest to tell letters apart, but feels of today'),('barlow','Barlow','Highway plates. Narrow, fits more, a little cold')]):
    x=40+(i%2)*1290; y=40+(i//2)*1230
    b+=T(x,y,t)+N(x,y+62,c)+P(x,y+120,1250,560,'r_'+k,1920,670,150)+P(x,y+700,1250,430,'rh_'+k,1920,0,650)
open('ui/b_let.html','w').write(B%(2620,2480)+b)
b=T(40,44,'Noon')+T(1330,44,'Evening')
for i,k in enumerate(('teddy','delphine','nick')):
    y=120+i*735; b+=P(40,y,1250,703,f'c_{k}_noon',1250)+P(1330,y,1250,703,f'c_{k}_night',1250)
b+=T(40,2350,'Coral line against the police line, as color-blind players see it')
for i,(k,t) in enumerate((('deutan','No green'),('protan','No red'),('tritan','No blue'))): b+=P(40+i*860,2430,820,461,'cv_'+k,820)+N(40+i*860,2900,t)
open('ui/b_col.html','w').write(B%(2620,2970)+b)
