import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from food import *
K=sys.argv[1]; SC=int(sys.argv[2]); SM=int(sys.argv[3])
P=lambda x,y:((x-960)/100,(540-y)/100)
def nodes(name,col,rough):
    m=mat(name,col,rough); t=m.node_tree; b=t.nodes['Principled BSDF']; return m,t,b,t.nodes.new,t.links.new
def coord(t): c=t.nodes.new('ShaderNodeNewGeometry'); return c.outputs['Position']
def noise(t,scale,detail=6,rough=.6,kind='ShaderNodeTexNoise'):
    n=t.nodes.new(kind); n.inputs['Scale'].default_value=scale
    if kind=='ShaderNodeTexNoise': n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough
    t.links.new(coord(t),n.inputs['Vector']); return n
def ramp(t,src,a,b,ca,cb):
    r=t.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position,e[1].position=a,b; e[0].color,e[1].color=ca,cb; t.links.new(src,r.inputs[0]); return r.outputs[0]
def bump(t,b,parts,dist=.05):
    prev=None
    for src,k in parts:
        u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=k; u.inputs['Distance'].default_value=dist; t.links.new(src,u.inputs['Height'])
        if prev: t.links.new(prev,u.inputs['Normal'])
        prev=u.outputs[0]
    t.links.new(prev,b.inputs['Normal'])
def relief(t):
    'the height of the surface, the same for ground and paint, so the paint lies in it'
    if K in('asphalt',): return [(noise(t,17,2,kind='ShaderNodeTexVoronoi').outputs[0],.5),(noise(t,34,4,.7).outputs[0],.3),(noise(t,1.2,3).outputs[0],.12)]
    if K=='brick':
        br=t.nodes.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=1.5; br.inputs['Row Height'].default_value=.5; br.inputs['Mortar Size'].default_value=.035; br.inputs['Mortar Smooth'].default_value=.5; br.inputs['Color1'].default_value=(1,1,1,1); br.inputs['Color2'].default_value=(.86,.86,.86,1); br.inputs['Mortar'].default_value=(0,0,0,1); t.links.new(coord(t),br.inputs['Vector']); return [(br.outputs[0],.9),(noise(t,7,8,.7).outputs[0],.28),(noise(t,40,3).outputs[0],.12)]
    if K=='tile': 
        br=t.nodes.new('ShaderNodeTexBrick'); br.offset=.5; br.inputs['Brick Width'].default_value=1.8; br.inputs['Row Height'].default_value=.9; br.inputs['Mortar Size'].default_value=.02; br.inputs['Mortar Smooth'].default_value=.3; br.inputs['Color1'].default_value=(1,1,1,1); br.inputs['Color2'].default_value=(1,1,1,1); br.inputs['Mortar'].default_value=(0,0,0,1); t.links.new(coord(t),br.inputs['Vector']); return [(br.outputs[0],.8),(noise(t,.8,2).outputs[0],.25)]
    return [(noise(t,60,2).outputs[0],.03)]
SET={'asphalt':('#3c4454',.78),'brick':('#1c3f4a',.62),'tile':('#123a5a',.22)}
def ground():
    c,r=SET[K]; m,t,b,N,L=nodes('g',c,r); bump(t,b,relief(t)); base=rgb(c)
    d=tuple(x*.55 for x in base[:3])+(1,); l=tuple(min(1,x*1.7) for x in base[:3])+(1,)
    L(ramp(t,noise(t,2.2 if K!='asphalt' else 18,8,.7).outputs[0],.32,.72,d,l),b.inputs['Base Color'])
    if K=='brick':   # the old brick shows where the wall paint has gone
        mx=N('ShaderNodeMix'); mx.data_type='RGBA'; L(ramp(t,noise(t,1.7,10,.72).outputs[0],.63,.66,(0,0,0,1),(1,1,1,1)),mx.inputs[0]); L(b.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); mx.inputs[7].default_value=rgb('#7a3b2a'); L(mx.outputs[2],b.inputs['Base Color'])
    if K=='asphalt':  # stones of different grays in the tar, and a few cracks filled with fresh tar
        v=noise(t,17,2,kind='ShaderNodeTexVoronoi'); hs=N('ShaderNodeSeparateColor'); L(v.outputs[1],hs.inputs[0]); L(ramp(t,hs.outputs[0],.0,1,rgb('#1e2430'),rgb('#6d7688')),b.inputs['Base Color'])
        c=N('ShaderNodeTexVoronoi'); c.feature='DISTANCE_TO_EDGE'; c.inputs['Scale'].default_value=.17; w=noise(t,1.3,6,.7); ad=N('ShaderNodeVectorMath'); ad.operation='ADD'; sc=N('ShaderNodeVectorMath'); sc.operation='SCALE'; sc.inputs[3].default_value=1.5; L(w.outputs[1],sc.inputs[0]); L(coord(t),ad.inputs[0]); L(sc.outputs[0],ad.inputs[1]); L(ad.outputs[0],c.inputs['Vector'])
        mx=N('ShaderNodeMix'); mx.data_type='RGBA'; L(ramp(t,c.outputs[0],.006,.012,(1,1,1,1),(0,0,0,1)),mx.inputs[0]); L(b.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); mx.inputs[7].default_value=rgb('#0b0e14'); L(mx.outputs[2],b.inputs['Base Color'])
    if K=='asphalt': L(ramp(t,noise(t,.55,5).outputs[0],.50,.58,(.85,.85,.85,1),(.42,.42,.42,1)),b.inputs['Roughness'])  # it has rained: some of it is still wet
    add('gr',[(-12,-8,0),(12,-8,0),(12,8,0),(-12,8,0)],[(0,1,2,3)],m)
def paint(pts,w,wear=.60,z=.004):
    m,t,b,N,L=nodes('paint','#ffb000',.5); bump(t,b,[(s,k*.6) for s,k in relief(t)])
    L(ramp(t,noise(t,5,8,.7).outputs[0],.3,.75,rgb('#f0a000'),rgb('#ffbe1e')),b.inputs['Base Color'])
    mx=N('ShaderNodeMath'); mx.operation='MULTIPLY'; L(ramp(t,noise(t,3.2,12,.78).outputs[0],wear,wear+.03,(1,1,1,1),(0,0,0,1)),mx.inputs[0]); L(ramp(t,noise(t,22,5,.7).outputs[0],wear+.03,wear+.07,(1,1,1,1),(0,0,0,1)),mx.inputs[1]); L(mx.outputs[0],b.inputs['Alpha'])
    path_ribbon([P(*q) for q in pts],w/100,z,m,th=0,name='line')
def arc2(cx,cy,r,a0,a1,n=60): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def seg2(a,b,n=60): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
if __name__=='__main__':
    ground()
    if K=='asphalt': paint(seg2((130,-60),(130,1140)),44)
    if K=='brick' and len(sys.argv)<5: paint(seg2((150,-60),(150,860))+arc2(290,860,140,180,90)[1:]+seg2((290,1000),(2000,1000))[1:],44,.62)
    if K=='tile': paint(seg2((-60,960),(2000,960)),44,.70)
    world('#8fa6c4',.20)
    if K=='asphalt': area((11,9,7),(0,0,0),5,1500,(1,.80,.58)); area((-12,-4,8),(-3,0,0),6,900,(.55,.76,1))
    if K=='brick': area((-8,9.5,5),(1,0,0),4,1500,(1,.82,.60)); area((11,-1,6),(3,0,0),4,520,(.6,.8,1))
    if K=='tile': area((-3,8,4),(0,0,0),3,650,(.86,.96,1)); area((8,-6,4),(4,0,0),2,200,(1,.8,.6))
    cam=camera((0,0,20),(0,.0001,0),50); cam.data.type='ORTHO'; cam.data.ortho_scale=19.2; cam.rotation_euler=(0,0,0)
    render(S+f'out/mat_{K}{"0" if len(sys.argv)>4 else ""}.png',SC,SM,expo=.15)
