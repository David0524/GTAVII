import sys; sys.argv=[sys.argv[0],'steel']+sys.argv[1:]
exec(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'mat.py')).read().split("if __name__=='__main__':")[0])
import bmesh
# the front of a payphone: gray hammered enamel, a chromed ring, a black finger wheel over cream numbers
def cyl(x,y,r,z0,z1,m,bev=.03,seg=96):
    b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=z1-z0); bmesh.ops.bevel(b,geom=[e for e in b.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-5],offset=bev,segments=3,affect='EDGES'); me=bpy.data.meshes.new('c'); b.to_mesh(me); me.shade_smooth(); me.materials.append(m); o=bpy.data.objects.new('c',me); bpy.context.scene.collection.objects.link(o); o.location=(*P(x,y),(z0+z1)/2); return o
def torus(x,y,R,r,z,m):
    bpy.ops.mesh.primitive_torus_add(location=(*P(x,y),z),major_radius=R,minor_radius=r,major_segments=96,minor_segments=16); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth()
m,t,b,N,L=nodes('g','#26303c',.38); bump(t,b,[(noise(t,11,3,.5).outputs[0],.35)]); b.inputs['Metallic'].default_value=.35; b.inputs['Coat Weight'].default_value=.4; add('gr',[(-12,-8,0),(12,-8,0),(12,8,0),(-12,8,0)],[(0,1,2,3)],m)
ch=mat('ch','#d8dbe0',.14,metal=1); bk=mat('bk','#08090b',.16,coat=.6); cr=mat('cr','#efe4c8',.45); ink=mat('ik','#101010',.6)
dx,dy,D=470,560,3.3
cyl(dx,dy,D,0,.10,cr); torus(dx,dy,D+.02,.07,.10,ch)
w=cyl(dx,dy,D*.955,.14,.26,bk,.05); w.data.shade_flat()
for i in range(10):
    a=math.radians(-62-i*30); hx,hy=dx+D*74*math.cos(a),dy+D*74*math.sin(a); c=cyl(hx,hy,.47,-.3,.6,bk,.0,64); md=w.modifiers.new('b','BOOLEAN'); md.operation='DIFFERENCE'; md.object=c; c.hide_render=True; torus(hx,hy,.475,.03,.262,bk)
    x,y=P(hx,hy); text(['1','2','3','4','5','6','7','8','9','0'][i],'../type/T74Line',.62,(x,y-.22,.112),(0,0,0),ink,'CENTER')
cyl(dx,dy,D*.44,.24,.36,ch,.04); cyl(dx,dy,D*.415,.35,.37,cr,.004)
a0=math.radians(0); x,y=P(dx+D*100*.86,dy-6); f=cyl(dx+D*86,dy-8,.10,.2,.36,ch,.03); f.scale=(5.2,1,1)
world('#8fa6c4',.35); area((-7,9,7),(-4,0,0),3,900,(1,.84,.62)); l2=area((9,5,9),(2,0,0),6,700,(.66,.82,1)); l2.visible_glossy=False; area((-4.9,-7,5),(-4.9,0,0),2,120,(1,1,1))
cam=camera((0,0,20),(0,.0001,0),50); cam.data.type='ORTHO'; cam.data.ortho_scale=19.2; cam.rotation_euler=(0,0,0); render(S+'out/mat_phone.png',int(sys.argv[2]),int(sys.argv[3]),expo=.1)
