from city import *
import struct, os
F=S+'food/public/food'
_m={}
def fload(name):
    b=open(f'{F}/{name}.bin','rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); s=h['steps'][0]; at=4+n+s['at']
    a=np.frombuffer(b,np.dtype([('p','<i2',4),('n','i1',4),('u','<u2',2),('a','u1',4),('b','u1',4)]),s['verts'],at); I=np.frombuffer(b,'<u2',s['index'],at+s['verts']*24).reshape(-1,3); P=a['p'][:,:3]*h['scale']; nn=a['n'][:,:3]/127.
    return h,np.c_[P[:,0],-P[:,2],P[:,1]],np.c_[nn[:,0],-nn[:,2],nn[:,1]],a['u']/65535.,a['a']/255.,I
def fmat(sheet):
    if sheet in _m: return _m[sheet]
    m=bpy.data.materials.new(sheet); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{F}/{sheet}.webp'); t.links.new(i.outputs[0],b.inputs['Base Color'])
    w=t.nodes.new('ShaderNodeAttribute'); w.attribute_name='wet'; s=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(w.outputs['Color'],s.inputs[0]); r=t.nodes.new('ShaderNodeMapRange')
    for k,v in ((1,0),(2,1),(3,.85),(4,.16)): r.inputs[k].default_value=v
    t.links.new(s.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Roughness']); _m[sheet]=m; return m
def dish(d,x,y,yaw=0,z=0,k=1,sheet='counter'):
    h,P,nn,uv,at,I=fload(d); me=bpy.data.meshes.new(d); me.from_pydata((P*k).tolist(),[],I.tolist()); l=me.uv_layers.new(); f=uv[I.ravel()]; l.data.foreach_set('uv',np.c_[f[:,0],1-f[:,1]].ravel()); me.shade_smooth(); me.normals_split_custom_set(nn[I.ravel()].tolist()); c=me.color_attributes.new('wet','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.c_[at[:,2],at[:,3],at[:,0],np.ones(len(at))].ravel()); me.materials.append(fmat(h['sheet'] if h['sheet']!='*' else sheet)); o=bpy.data.objects.new(d,me); bpy.context.scene.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler[2]=math.radians(yaw); return o,P*k
def text(s,font,size,loc,rot,m,align='LEFT',spacing=1,extrude=0,bevel=0):
    c=bpy.data.curves.new(s,'FONT'); c.body=s; c.font=bpy.data.fonts.load(S+'ttf/'+font+'.ttf'); c.size=size; c.align_x=align; c.space_character=spacing; c.shear=0; c.extrude=extrude; c.bevel_depth=bevel; o=bpy.data.objects.new(s,c); o.data.materials.append(m); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; return o
def area(loc,to,size,power,col,sy=None):
    L=bpy.data.objects.new('a',bpy.data.lights.new('a','AREA')); bpy.context.scene.collection.objects.link(L); L.data.size=size; L.data.energy=power; L.data.color=col
    if sy: L.data.shape='RECTANGLE'; L.data.size_y=sy
    L.location=loc; L.rotation_euler=(Vector(loc)-Vector(to)).to_track_quat('Z','Y').to_euler(); return L
def path_ribbon(pts,w,z,m,th=.0012,res=24,name='stripe'):
    """pts: list of ('l',x,y) / arcs given as dense points"""
    Q=np.array(pts,float); T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; L=Q+N*w/2; R=Q-N*w/2; n=len(Q); return add(name,[(*a,z+th) for a in L]+[(*a,z+th) for a in R],[(i,n+i,n+i+1,i+1) for i in range(n-1)],m)
