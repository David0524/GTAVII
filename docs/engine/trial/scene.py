"""merge exported pieces to one triangle soup: scene.bin = n u32, then n*9 f32; color.bin = n*3 f32 ; lamps"""
import sys,os,json,struct,math
from array import array
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import glb
G='/home/user/GTAVII/unreal/Import/_generated'; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b=json.load(open(S+'/block.json')); pos=array('f'); col=array('f')
def load(id):
    d=f'{G}/{id}'
    if not os.path.isdir(d): return None
    a=json.load(open(d+'/asset.json')); doc,bin_=glb.read(f'{d}/{id}.glb'); out=[]
    def acc(i,fmt,n):
        A=doc['accessors'][i]; v=doc['bufferViews'][A['bufferView']]; r=array(fmt); r.frombytes(bin_[v['byteOffset']:v['byteOffset']+A['count']*n*r.itemsize]); return r
    for n in doc['nodes']:
        for p in doc['meshes'][n['mesh']]['primitives']:
            m=doc['materials'][p['material']]['name']; out.append((n['name'],a['materials'][m],acc(p['attributes']['POSITION'],'f',3),acc(p['indices'],'I',1)))
    return a,out
def add(q,p,yaw,skip=()):
    c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw))
    for name,m,P,I in q[1]:
        if name in skip or m['type']=='glass': continue
        w=[0.0]*len(P)
        for k in range(0,len(P),3): w[k]=P[k]*c+P[k+2]*s+p[0]; w[k+1]=P[k+1]+p[1]; w[k+2]=-P[k]*s+P[k+2]*c+p[2]
        for i in I: pos.extend(w[3*i:3*i+3])
        for _ in range(len(I)//3): col.extend(m['color'])
built=[]
for h in b['buildings']:
    q=load(h['asset']) if 'asset' in h else None
    if q: add(q,q[0]['place']['p'],0); built.append(f"b_{h['game_id']}")
add(load('sm_ground_fifth_23rd'),[0,0,0],0); add(load('sm_shells_fifth_23rd'),[0,0,0],0,built)
C={}
for q in b['put']:
    if q['asset'] not in C: C[q['asset']]=load(q['asset'])
    if C[q['asset']]: add(C[q['asset']],q['p'],q['yaw'])
n=len(pos)//9; open(S+'/scene.bin','wb').write(struct.pack('<I',n)+pos.tobytes()); open(S+'/color.bin','wb').write(col.tobytes())
L=[l['p'] for l in b['lamps']]; open(S+'/lamps.bin','wb').write(struct.pack('<I',len(L))+b''.join(struct.pack('<4f',*p,1) for p in L)); print(n,'triangles',len(L),'lamps')
