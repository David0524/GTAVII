import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
counter=mat('c','#12666a',.28,coat=.4); Y=mat('y','#ffae00',.5); ink=mat('ink','#fff3dc',.5); steel=mat('st','#c9c9c4',.22,metal=1)
add('top',[(-3,-.36,0),(3,-.36,0),(3,5,0),(-3,5,0)],[(0,1,2,3)],counter)
# ribbed steel edge, front
for i in range(5): add(f'e{i}',[(-3,-.362-.003*(i%2),-.012*i),(3,-.362-.003*(i%2),-.012*i),(3,-.365,-.012*i-.011),(-3,-.365,-.012*i-.011)],[(3,2,1,0)],steel)
def arc(cx,cy,r,a0,a1,n=60): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def seg(a,b,n=30): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
tx,ty,r=-.44,.10,.162; W=.04
p=seg((-3,ty-r),(tx,ty-r))+arc(tx,ty,r,-90,270,120)+seg((tx,ty-r),(.50,ty-r))[1:]
A=68; R=.17; p+=arc(.50,ty-r+R,R,-90,-90+A,40)[1:]
ex,ey=p[-1]; p+=[(ex+math.cos(math.radians(A))*t,ey+math.sin(math.radians(A))*t) for t in np.linspace(.02,1.4,40)]
o=path_ribbon(p,W,.0004,Y); n=len(p)
for i,v in enumerate(o.data.vertices): v.co.z+= (i%n)*2e-6
SP='league-spartan-900'; B7='league-spartan-700'
items=[('tuna',tx,ty,18),('egg_cream',.0,.12,0),('eggs',.40,.11,-10),('coffee',-.50,.52,40),('buttered_roll',-.05,.54,12),('pie',.40,.53,150)]
P={}
for d,x,y,yaw in items: dish(d,x,y,yaw,0,1.12); P[d]=(x,y,0)
world('#5b6b78',.7)
L=[area((-1.1,.9,1.7),(0,.2,0),.7,40,(1,.82,.6)),area((1.6,-.5,1.5),(0.2,.2,0),1.1,16,(.7,.84,1)),area((0,2.2,.7),(0,.3,0),2.6,13,(1,.62,.32),.3)]
for l in L: l.visible_glossy=False
cam=camera((0,-.98,1.0),(0,.14,0),36)
cam.data.dof.use_dof=True; cam.data.dof.focus_distance=1.45; cam.data.dof.aperture_fstop=5.6
json.dump(project(P),open(S+'out/shop1.json','w')); render(S+'out/shop1.png',int(sys.argv[1]),int(sys.argv[2]),expo=.5)
