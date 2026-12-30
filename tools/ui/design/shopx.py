import sys; sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'bl'))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
counter=mat('c','#12666a',.28,coat=.4); Y=mat('y','#ffae00',.5); ink=mat('ink','#fff3dc',.5); steel=mat('st','#c9c9c4',.22,metal=1)
# laminate: small pale and dark flecks under a clear coat
_t=counter.node_tree; _b=_t.nodes['Principled BSDF']; _g=_t.nodes.new('ShaderNodeNewGeometry')
def flecks(scale,cut,col,prev,off):
    v=_t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=scale; mp=_t.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(off,off*2,0); mp.inputs['Rotation'].default_value=(0,0,off); mp.inputs['Scale'].default_value=(1,.38,1); _t.links.new(_g.outputs['Position'],mp.inputs[0]); _t.links.new(mp.outputs[0],v.inputs['Vector'])
    m=_t.nodes.new('ShaderNodeMath'); m.operation='LESS_THAN'; m.inputs[1].default_value=cut; _t.links.new(v.outputs[0],m.inputs[0]); x=_t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; f=_t.nodes.new('ShaderNodeMath'); f.operation='MULTIPLY'; f.inputs[1].default_value=.55; _t.links.new(m.outputs[0],f.inputs[0]); _t.links.new(f.outputs[0],x.inputs[0])
    if prev is None: x.inputs[6].default_value=rgb('#12666a')
    else: _t.links.new(prev,x.inputs[6])
    x.inputs[7].default_value=rgb(col); return x.outputs[2]
_o=flecks(95,.20,'#2f8683',None,.3); _o=flecks(110,.20,'#0b4d51',_o,1.1); _o=flecks(64,.085,'#a9c4ae',_o,2.0); _t.links.new(_o,_b.inputs['Base Color'])
add('top',[(-3,-.36,0),(3,-.36,0),(3,5,0),(-3,5,0)],[(0,1,2,3)],counter)
# ribbed steel edge, front
for i in range(5): add(f'e{i}',[(-3,-.362-.003*(i%2),-.012*i),(3,-.362-.003*(i%2),-.012*i),(3,-.365,-.012*i-.011),(-3,-.365,-.012*i-.011)],[(3,2,1,0)],steel)
def arc(cx,cy,r,a0,a1,n=60): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def seg(a,b,n=30): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
tx,ty,r=-.44,.10,.162; W=.04
p=seg((-3,ty-r),(tx,ty-r))+arc(tx,ty,r,-90,270,120)+seg((tx,ty-r),(.50,ty-r))[1:]
A=68; R=.17; p+=arc(.50,ty-r+R,R,-90,-90+A,40)[1:]
ex,ey=p[-1]; p+=[(ex+math.cos(math.radians(A))*t,ey+math.sin(math.radians(A))*t) for t in np.linspace(.02,1.4,40)]
n=len(p)

SP='league-spartan-900'; B7='league-spartan-700'
items=[('tuna',tx,ty,18),('egg_cream',.0,.12,0),('eggs',.40,.11,-10),('coffee',-.50,.52,40),('buttered_roll',-.05,.54,12),('pie',.40,.53,150)]
P={}
for d,x,y,yaw in items: dish(d,x,y,yaw,0,1.12); P[d]=(x,y,0)
world('#5b6b78',.7)
L=[area((-1.1,.9,1.7),(0,.2,0),.7,40,(1,.82,.6)),area((1.6,-.5,1.5),(0.2,.2,0),1.1,16,(.7,.84,1)),area((0,2.2,.7),(0,.3,0),2.6,13,(1,.62,.32),.3)]
for l in L: l.visible_glossy=False
cam=camera((0,-.98,1.0),(0,.14,0),36)
cam.data.dof.use_dof=True; cam.data.dof.focus_distance=1.45; cam.data.dof.aperture_fstop=5.6
import os
MODE=sys.argv[3]
if MODE=='empty':
    for ob in list(bpy.context.scene.objects):
        if ob.name.split('.')[0] in [i[0] for i in items]: ob.hide_render=True
json.dump(project(P),open(S+'out/shopx.json','w')); render(S+f'out/shop_{MODE}.png',int(sys.argv[1]),int(sys.argv[2]),expo=.5)

if MODE=='full':
    for ob in bpy.context.scene.objects:
        if ob.name.split('.')[0] in [i[0] for i in items]: ob.name='zz'+ob.name
    mask(S+'out/shop_dishes_mask.png','zz',100)
