import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
g=mat('g','#1a49d6',.75); C=mat('c','#fff4df',.7); R=mat('r','#ff4a2e',.6)
add('g',[(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],[(0,1,2,3)],g)
G='gloock-400'
from fontTools.ttLib import TTFont
_f=TTFont(S+'ttf/gloock-400.ttf'); _c=_f.getBestCmap(); _h=_f['hmtx']; _u=_f['head'].unitsPerEm
def t(s,sz,x,y,m=C,sp=.93,kern={}):
    # letter by letter, spaced by hand (so touching letters do not cut holes in each other)
    k=text('x',G,sz,(0,0,-5),(0,0,0),m); 
    for i,ch in enumerate(s):
        if ch!=' ': text(ch,G,sz,(x,y,.0015+.0004*(i%2)),(0,0,0),m,'LEFT',1,extrude=.0015)
        x+=_h[_c[ord(ch)]][0]/_u*sz*SC*sp+kern.get(i,0)*sz
SC=.80
t('Tuna',.56,-.80,.225,kern={0:-.05}); t('on rye',.56,-.80,-.115)
t('85¢',.40,.30,.30,R)
dish('tuna',.50,.03,24,.004,1.95)
P={}
it=[('egg_cream','Egg cream','35¢',-.66,.85),('coffee','Coffee','20¢',-.36,.8),('buttered_roll','Buttered roll','15¢',-.06,.62),('pie','Pie','30¢',.24,.8),('eggs','Blue-plate special','$1.75',.57,.72)]
for d,n,p,x,k in it: dish(d,x,-.32,{'coffee':30,'pie':150,'buttered_roll':10}.get(d,0),0,k); P[d]=(x,-.335,0); P[d+'_b']=(x,-.43,0)
world('#ffffff',.45); area((-1.5,1.3,1.5),(0,0,0),.35,46,(1,.95,.86)); area((1.6,-.8,1.8),(0,0,0),1.6,9,(.9,.95,1))
cam=camera((0,-.86,1.62),(0,.0,0),36)
json.dump(project(P),open(S+'out/shop3.json','w')); render(S+'out/shop3.png',int(sys.argv[1]),int(sys.argv[2]),expo=.1,look='None',view='Standard')
