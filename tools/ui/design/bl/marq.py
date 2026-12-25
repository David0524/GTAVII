import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
VF=60;W,H,D=8.6,2.72,3.0
def box(n,x0,x1,y0,y1,z0,z1,m): return add(n,[(x,y,z) for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m)
frame=mat('f','#7a1512',.35,coat=.5); dark=mat('d','#15110f',.5); steel=mat('s','#b9b6ae',.25,metal=1); K=mat('k','#0c0a09',.55); R=mat('r','#d81408',.45,.55)
bulb=mat('b','#ffc070',.3,26); 
box('body',-.45,W+.45,.03,D,-.45,H+.45,frame)
rows=[('Continue',1),('New game',0),('Profiles & saves',0),('Settings  Credits',0)]
rh=H/4
for i,(t,sel) in enumerate(rows):
    z=H-rh*(i+1); p=mat(f'p{i}','#fff3da' if sel else '#ffdb96',.5,2.6 if sel else .62); add(f'p{i}',[(0,0,z),(W,0,z),(W,0,z+rh),(0,0,z+rh)],[(0,1,2,3)],p)
    box(f'r{i}',0,W,-.02,0,z-.012,z+.012,steel)
    text(t.upper(),'league-gothic-400',.80,(W/2,-.045,z+.06),(90,0,0),R if sel else K,'CENTER',1.16,extrude=.012)
# bulbs: a double row round the frame
V=[];F=[]
import bmesh
def bulbs(pts,r,m,name):
    me=bpy.data.meshes.new(name); b=bmesh.new()
    for c in pts:
        g=bmesh.ops.create_uvsphere(b,u_segments=10,v_segments=7,radius=r)
        bmesh.ops.translate(b,vec=c,verts=g['verts'])
    b.to_mesh(me); b.free(); me.materials.append(m); me.shade_smooth(); bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,me))
pt=[]
for x in np.arange(-.22,W+.23,.2875): pt+=[(x,-.0,-.22),(x,0,H+.22)]
for z in np.arange(.03,H,.272): pt+=[(-.22,0,z),(W+.22,0,z)]
bulbs(pt,.062,bulb,'edge')
# the ceiling under it: bulbs in rows, over the sidewalk
box('ceil',-.45,W+.45,.03,D,-.5,-.451,mat('ce','#d9c9a8',.4))
bulbs([(x,y,-.55) for x in np.arange(-.2,W+.3,.46) for y in np.arange(.25,D,.46)],.06,mat('b2','#ffb866',.3,16),'under')
# the name: painted sheet letters with a tube on the edge
def neon(s,font,size,loc,col,fillcol,sp=1,tube=.032):
    text(s,font,size,loc,(90,0,0),mat('pf'+s,fillcol,.4,.25),'LEFT',sp,extrude=.05)
    o=text(s,font,size,(loc[0],loc[1]-.12,loc[2]),(90,0,0),mat('pn'+s,col,.3,9),'LEFT',sp); o.data.fill_mode='NONE'; o.data.bevel_depth=tube; o.data.bevel_resolution=2; return o
neon('Tenderloin','galada-400',2.75,(-.1,.35,H+.82),'#ff2e1f','#5a0d0a',.97)
neon("’74",'galada-400',2.2,(6.75,.35,H+1.0),'#58d7ff','#0b3a4a',.97)
# posts holding the name
for x in np.arange(.3,W,1.1): box('po',x,x+.05,.45,.5,H+.4,H+1.3,dark)
box('ba',-.3,W+.3,.42,.5,H+.78,H+.84,dark)
world('#3b4a6b',.35)
import mathutils
cam=camera((0,0,0),(0,1,math.tan(math.radians(6))),36/2/(math.tan(math.radians(VF/2))*16/9))
# stand the sign on the left house, over the sidewalk: everything but the camera and the light moves together
M=mathutils.Matrix.Translation((-9.5,9.5,1.62))@mathutils.Matrix.Rotation(math.radians(15),4,'Z')
for o in bpy.context.scene.objects:
    if o.type not in ('CAMERA','LIGHT'): bpy.context.view_layer.update(); o.matrix_world=M@o.matrix_world
P={f'row{i}':tuple(M@Vector((0,-.05,H-rh*(i+.5)))) for i in range(4)}
json.dump(project(P),open(S+'out/marq.json','w')); render(S+'out/marq.png',int(sys.argv[1]),int(sys.argv[2]),transparent=True,expo=-.1)
