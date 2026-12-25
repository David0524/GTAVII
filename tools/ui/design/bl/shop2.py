import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
steel=mat('s','#8d9196',.2,metal=1); K=mat('k','#0c0a09',.55); Rr=mat('r','#c4120c',.45); rail=mat('ra','#6d6a63',.3,metal=1); red=mat('fr','#6b1210',.3,coat=.5); wall=mat('w','#2a1b18',.6)
def box(n,x0,x1,y0,y1,z0,z1,m): return add(n,[(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
box('top',-3,3,-.5,.62,-.05,0,steel); box('wall',-4,4,1.0,1.05,-1,3,wall)
Y=.62; items=[('TUNA ON RYE','85¢',1),('EGG CREAM','35¢',0),('BLUE-PLATE','$1.75',0),('COFFEE','20¢',0),('BUTTERED ROLL','15¢',0),('PIE','30¢',0)]
cw,ch=.70,.19; x0=-1.05; z0=.30
box('fr',x0-.05,x0+3*cw+.05,Y+.01,Y+.09,z0-.05,z0+2*ch+.05,red)
for i,(n,p,s) in enumerate(items):
    x=x0+(i%3)*cw; z=z0+(1-i//3)*ch; m=mat(f'p{i}','#fff0d0' if s else '#e9c98f',.5,2.6 if s else .33); add(f'p{i}',[(x,Y,z),(x+cw,Y,z),(x+cw,Y,z+ch),(x,Y,z+ch)],[(0,1,2,3)],m)
    q=Rr if s else K; text(n,'league-gothic-400',.118,(x+.03,Y-.006,z+.052),(90,0,0),q,'LEFT',1.03,extrude=.002); text(p,'league-gothic-400',.118,(x+cw-.03,Y-.006,z+.052),(90,0,0),q,'RIGHT',1.04,extrude=.002)
for j in range(3): box(f'ra{j}',x0,x0+3*cw,Y-.006,Y,z0+j*ch-.003,z0+j*ch+.003,rail)
import bmesh
def bulbs(pts,r,m,name):
    me=bpy.data.meshes.new(name); b=bmesh.new()
    for c in pts: q=bmesh.ops.create_uvsphere(b,u_segments=12,v_segments=8,radius=r); bmesh.ops.translate(b,vec=c,verts=q['verts'])
    b.to_mesh(me); b.free(); me.materials.append(m); me.shade_smooth(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,me))
bulbs([(x,Y-.01,z) for x in np.arange(x0-.025,x0+3*cw+.05,.0955) for z in (z0-.025,z0+2*ch+.025)],.0115,mat('b','#ffc070',.3,20),'bulbs')
D=[('tuna',-.65,-.02,18),('egg_cream',-.37,.06,0),('eggs',-.11,-.01,-10),('coffee',.18,.05,40),('buttered_roll',.42,.05,12),('pie',.67,.0,150)]
P={}
for d,x,y,a in D: dish(d,x,y,a); P[d]=(x,y,0)
# a ring of glass round the one you point at
c=bpy.data.curves.new('ring','CURVE'); c.dimensions='3D'; c.bevel_depth=.006; sp=c.splines.new('POLY'); N=80; sp.points.add(N-1)
for i in range(N): sp.points[i].co=(-.65+.152*math.cos(6.2832*i/N),-.02+.152*math.sin(6.2832*i/N),.012,1)
sp.use_cyclic_u=True; o=bpy.data.objects.new('ring',c); c.materials.append(mat('rn','#ff2418',.3,14)); bpy.context.scene.collection.objects.link(o)
world('#1a2036',.35)
area((-.66,-.2,1.05),(-.66,-.02,0),.12,5.5,(1,.86,.66)); area((.4,-.7,1.3),(.3,.1,0),1.2,3.2,(.75,.85,1))
cam=camera((0,-1.72,.62),(0,.2,.232),37)
json.dump(project(P),open(S+'out/shop2.json','w')); render(S+'out/shop2.png',int(sys.argv[1]),int(sys.argv[2]),expo=.2)
