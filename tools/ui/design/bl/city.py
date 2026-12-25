import bpy, json, math, sys, numpy as np
from mathutils import Vector
S=__import__('os').environ['BOARD_DIR'].rstrip('/')+'/'  # working folder: city.json, bway.json, ttf/, food/, int/, out/
def rgb(h): 
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name,col,rough=.8,emit=0,metal=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    if emit: b.inputs['Emission Color'].default_value=rgb(col); b.inputs['Emission Strength'].default_value=emit
    return m
def add(name,verts,faces,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(m); me.validate(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    return o
def city(bm,gm,sm,pm,box,minh=0):
    seen=set(); c=json.load(open(S+'city.json')); V=[];F=[]
    x0,x1,z0,z1=box
    def ok(r): 
        x=sum(p[0] for p in r)/len(r); z=sum(p[1] for p in r)/len(r); return x0<x<x1 and z0<z<z1
    def clean(r):
        r=[p for i,p in enumerate(r) if p!=r[i-1]]; a=sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r))); return r if a<0 else r[::-1]
    for r,h,m in c['B']:
        if len(r)<3 or not ok(r) or h<minh: continue
        ky=(round(sum(p[0] for p in r)/len(r)),round(sum(p[1] for p in r)/len(r)))
        if ky in seen: continue
        seen.add(ky); r=clean(r); n=len(r); k=len(V); V+= [(p[0],-p[1],m) for p in r]+[(p[0],-p[1],h) for p in r]; F.append(tuple(k+n+i for i in range(n)))
        for i in range(n): j=(i+1)%n; F.append((k+i,k+j,k+n+j,k+n+i))
    add('bld',V,F,bm)
    for kinds,m,z in (((1,),sm,.4),((3,),sm,.25),((4,),sm,.55),((2,),pm,.7)):
        V=[];F=[]
        for k0,r in c['G']:
            if k0 in kinds and ok(r) and len(r)>2: r=clean(r); k=len(V); z_=z+(len(F)*7%23)*.012; V+=[(p[0],-p[1],z_) for p in r]; F.append(tuple(range(k,k+len(r))))
        if V: add('g',V,F,m)
    add('ground',[(-9e3,-9e3,0),(9e3,-9e3,0),(9e3,9e3,0),(-9e3,9e3,0)],[(0,1,2,3)],gm)
def bway(z0,z1):
    P=[p for p in json.load(open(S+'bway.json')) if z1<=p[1]<=z0]
    # even spacing + smoothing
    P=np.array(P); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.arange(0,d[-1],6); Q=np.c_[np.interp(t,d,P[:,0]),np.interp(t,d,P[:,1])]
    for _ in range(14): Q[1:-1]=(Q[:-2]+2*Q[1:-1]+Q[2:])/4
    return Q
def ribbon(Q,w,z,m,th=2,name='line'):
    T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; L=Q+N*w/2; R=Q-N*w/2; n=len(Q); V=[(a[0],-a[1],z+th) for a in L]+[(a[0],-a[1],z+th) for a in R]+[(a[0],-a[1],z) for a in L]+[(a[0],-a[1],z) for a in R]; F=[]
    for i in range(n-1): F+=[(i,i+1,n+i+1,n+i),(2*n+i,2*n+i+1,i+1,i),(n+i,n+i+1,3*n+i+1,3*n+i)]
    return add(name,V,F,m)
def camera(eye,to,lens):
    s=bpy.context.scene; cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam; cam.data.lens=lens; cam.data.clip_end=20000; cam.location=eye; cam.rotation_euler=(Vector(to)-Vector(eye)).to_track_quat('-Z','Y').to_euler(); return cam
def render(out,scale=100,samples=32,look='AgX - Medium High Contrast',expo=0,transparent=False,view='AgX'):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=(samples>4 and 'mask' not in out); s.render.resolution_x=1920; s.render.resolution_y=1080; s.render.resolution_percentage=scale; s.view_settings.view_transform=view; s.view_settings.look=look; s.view_settings.exposure=expo; s.render.film_transparent=transparent; s.render.image_settings.file_format='PNG'; s.render.filepath=out; s.cycles.max_bounces=4; s.render.threads_mode='FIXED'; s.render.threads=4; bpy.ops.render.render(write_still=True)
def project(pts):
    from bpy_extras.object_utils import world_to_camera_view as w
    bpy.context.view_layer.update(); s=bpy.context.scene; o={}
    for k,p in pts.items(): c=w(s,s.camera,Vector(p)); o[k]=[round(c.x*1920,1),round((1-c.y)*1080,1)]
    return o
def sun(az,el,strength,col,ang=1.0):
    L=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); bpy.context.scene.collection.objects.link(L); L.data.energy=strength; L.data.color=col; L.data.angle=math.radians(ang)
    d=Vector((math.sin(math.radians(az))*math.cos(math.radians(el)),math.cos(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el)))); L.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def world(col,k):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=rgb(col); b.inputs[1].default_value=k
def windows(col,lit,strength,frac=.22,cell=(3.4,3.7),tint=('#ffd28a','#fff0cf')):
    m=mat('win',col,.9); t=m.node_tree; b=t.nodes['Principled BSDF']; N=t.nodes.new; K=t.links.new
    g=N('ShaderNodeNewGeometry'); p=N('ShaderNodeSeparateXYZ'); K(g.outputs['Position'],p.inputs[0]); q=N('ShaderNodeSeparateXYZ'); K(g.outputs['True Normal'],q.inputs[0])
    def M(op,a,b_=None):
        n=N('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((a,b_)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: K(v,n.inputs[i])
        return n.outputs[0]
    # along-wall coordinate = x*ny - y*nx
    u=M('DIVIDE',M('SUBTRACT',M('MULTIPLY',p.outputs[0],q.outputs[1]),M('MULTIPLY',p.outputs[1],q.outputs[0])),cell[0]); v=M('DIVIDE',p.outputs[2],cell[1])
    fu,fv=M('FRACT',u),M('FRACT',v); c=N('ShaderNodeCombineXYZ'); K(M('FLOOR',u),c.inputs[0]); K(M('FLOOR',v),c.inputs[1]); K(M('ROUND',M('MULTIPLY',q.outputs[0],7)),c.inputs[2]); w=N('ShaderNodeTexWhiteNoise'); K(c.outputs[0],w.inputs[0])
    box=M('MULTIPLY',M('MULTIPLY',M('GREATER_THAN',fu,.28),M('LESS_THAN',fu,.72)),M('MULTIPLY',M('GREATER_THAN',fv,.25),M('LESS_THAN',fv,.8))); on=M('MULTIPLY',box,M('MULTIPLY',M('LESS_THAN',w.outputs[0],frac),M('LESS_THAN',M('ABSOLUTE',q.outputs[2]),.5)))
    cr=N('ShaderNodeMix'); cr.data_type='RGBA'; s=N('ShaderNodeSeparateColor'); K(w.outputs[1],s.inputs[0]); K(s.outputs[2],cr.inputs[0]); cr.inputs[6].default_value=rgb(tint[0]); cr.inputs[7].default_value=rgb(tint[1]); K(cr.outputs[2],b.inputs['Emission Color']); K(M('MULTIPLY',on,M('MULTIPLY',M('ADD',s.outputs[1],.25),strength)),b.inputs['Emission Strength']); return m
def lamps(cls,m,step,off,r,h,box):
    V=[];F=[]; x0,x1,z0,z1=box
    O=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]; T=[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]
    for s in json.load(open(S+'int/public/data/streets.json')):
        if not s['n'] or not cls(s['n']): continue
        p=np.array(s['p']).reshape(-1,2); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
        for t in np.arange(step/2,d[-1],step):
            x=np.interp(t,d,p[:,0]); z=np.interp(t,d,p[:,1]); i=min(np.searchsorted(d,t),len(p)-1); e=p[i]-p[i-1]; e=e/(np.hypot(*e)+1e-9)
            if not(x0<x<x1 and z0<z<z1): continue
            for sg in (1,-1): k=len(V); c=(x-e[1]*off*sg,-(z+e[0]*off*sg),h); V+=[(c[0]+a*r,c[1]+b*r,c[2]+c_*r) for a,b,c_ in O]; F+=[(k+a,k+b,k+c_) for a,b,c_ in T]
    return add('lamps',V,F,m)
def mask(out,name='line',scale=100):
    """second pass: the named object white, everything else holds it out"""
    h=bpy.data.materials.new('hold'); h.use_nodes=True; t=h.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); k=t.nodes.new('ShaderNodeHoldout'); t.links.new(k.outputs[0],o.inputs[0])
    e=bpy.data.materials.new('wh'); e.use_nodes=True; t=e.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); k=t.nodes.new('ShaderNodeEmission'); t.links.new(k.outputs[0],o.inputs[0])
    for ob in bpy.context.scene.objects:
        if hasattr(ob.data,'materials'): ob.data.materials.clear(); ob.data.materials.append(e if ob.name.startswith(name) else h)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=0; s=bpy.context.scene; s.cycles.use_denoising=False
    render(out,scale,16,look='None',view='Standard',transparent=True)
