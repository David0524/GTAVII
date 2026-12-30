import sys; sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'bl')); from city import *
bpy.ops.wm.read_factory_settings(use_empty=True); BX=(-1500,800,-1800,420)
city(windows('#6f86a3',1,1.1,.035),mat('g','#1c2a40',.7),mat('s','#33455f',.9),mat('p','#3f6b52',1),BX)
ln=mat('l','#ff9a00',.6,1.05)
Q=bway(75,-655); n0=len(Q)
# past the Flatiron the line leaves the street: up over the roofs, a wide bend, then west along the foot of the picture
x,z=Q[0]; d=Q[0]-Q[6]; a0=math.atan2(d[1],d[0]); R=105; cx,cz=x-math.sin(a0)*R,z+math.cos(a0)*R
pts=[(cx+R*math.sin(a),cz-R*math.cos(a)) for a in np.linspace(a0,math.pi,40)]; ex,ez=pts[-1]; pts+=[(ex-t,ez) for t in np.arange(8,1500,8)]
A=np.array(pts[::-1]); full=np.r_[A[:-1],Q]; hgt=np.r_[np.full(len(A)-1,96.),np.interp(np.arange(n0),[0,10,34],[96,80,30])]
k=len(pts)-41; hgt[:k]=96
for _ in range(20): hgt[1:-1]=(hgt[:-2]+2*hgt[1:-1]+hgt[2:])/4
def rib(Q,w,z,m,th):
    T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; n=len(Q); V=[]; F=[]
    for s_,dz in ((1,th),(-1,th),(1,0),(-1,0)): V+=[(q[0]+s_*ww/2*nn[0],-(q[1]+s_*ww/2*nn[1]),h+dz) for q,nn,h,ww in zip(Q,N,z,w)]
    for i in range(n-1): F+=[(i,i+1,n+i+1,n+i),(2*n+i,2*n+i+1,i+1,i),(n+i,n+i+1,3*n+i+1,3*n+i),(2*n+i,3*n+i,3*n+i+1,2*n+i+1)]
    return add('line',V,F,m)
(lambda *a:None)(full,np.r_[np.full(len(A)-1,24.),np.interp(np.arange(n0),[0,30],[22,22])],hgt,ln,4)
world('#86a2cf',.6); sun(-68,18,6,(1,.62,.34),1.5)
eye=(-215,-1010,1080); to=(-215,325,0); camera(eye,to,36)
P={'player':(35,30,30),'flatiron':(8,-8,90),'corwin':(-232,655,12),'e26':(-93,262,12),'e28':(-150,410,12),'e30':(-205,560,12),'kaf':(-560,480,30),'fence':(-450,250,30),'ace':(60,230,30),'bond':(-520,900,30),'penn':(-600,760,40),'herald':(-330,860,40),'nav0':(-1000,-ez,98),'nav1':(ex,-ez,98)}
P.update({f'b{i}':(q[0],-q[1],10) for i,q in enumerate(Q[::6])})
json.dump(project(P),open(S+'out/mapn.json','w')); render(S+'out/mapn.png',int(sys.argv[1]),int(sys.argv[2]),expo=.25)
