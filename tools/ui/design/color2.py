import re,subprocess
H=open('ui/rh_franklin.html').read()
H=re.sub(r'<div class=a style="inset:0;background:radial-gradient\(900px.*?</div>','',H,1)
sh='<style>.sh{text-shadow:0 0 2px #070a12,0 0 3px #070a12,0 0 5px #070a12,0 0 9px #070a12,0 0 16px #070a12cc,0 0 28px #070a1299!important}svg.ov{filter:drop-shadow(0 0 2px #070a12) drop-shadow(0 0 7px #070a12aa)}</style>'
for n,c in (('teddy','#ffbe14'),('delphine','#ff8d86'),('nick','#6fb7e8')):
    for t,bg in (('noon','../day_hud.png'),('night','../out/hud1w_bg.png')):
        s=H.replace('../out/hud1w_bg.png',bg).replace('#ffbe14',c).replace('.y{color','.zz{color').replace('</style>',f'</style>{sh}<style>.y{{color:{c}!important}}</style>',1)
        if t=='noon': s=s.replace('8:43','12:15')
        open(f'ui/c_{n}_{t}.html','w').write(s); subprocess.run(['node','shot.cjs',f'ui/c_{n}_{t}.html',f'out/c_{n}_{t}.png','1920','1080'],check=True)
import numpy as np
from PIL import Image
# the route in the small map takes the lead's color too
m=Image.open('out/mini1c.png').convert('RGB'); a=np.asarray(m)/255.; hsv=np.asarray(m.convert('HSV'))/255.
k=np.clip((hsv[...,1]-.55)/.2,0,1)*((hsv[...,0]>.07)&(hsv[...,0]<.17)&(hsv[...,2]>.6))
for n,c in (('delphine',(255,141,134)),('nick',(111,183,232))):
    Image.fromarray(((a*(1-k[...,None])+np.array(c)/255*np.clip(hsv[...,2:3],.7,1)*k[...,None])*255).astype('uint8')).save(f'out/mini_{n}.png')
    for t in ('noon','night'):
        f=f'ui/c_{n}_{t}.html'; s=open(f).read().replace('mini1c.png',f'mini_{n}.png'); open(f,'w').write(s)
import glob
for f in glob.glob('ui/c_*_*.html'):
    s=open(f).read(); s=re.sub(r'\.y\{color:#\w+!important\}','.y{color:#ffbe14!important}',s); open(f,'w').write(s); subprocess.run(['node','shot.cjs',f,'out/'+f[3:-5]+'.png','1920','1080'],check=True)
# the hardest screen: coral line against the red police line
s=open('ui/line_fight.html').read().replace('#ffbe14','#ff8d86').replace('mini1c.png','mini_delphine.png'); open('ui/cv.html','w').write(s); subprocess.run(['node','shot.cjs','ui/cv.html','out/cv.png','1920','1080'],check=True)
M={'deutan':[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]],'protan':[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],'tritan':[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.303900]]}
L=(np.asarray(Image.open('out/cv.png').convert('RGB'))/255.)**2.2
for k,v in M.items(): Image.fromarray((np.clip(L@np.array(v).T,0,1)**(1/2.2)*255).astype('uint8')).save(f'out/cv_{k}.png')
