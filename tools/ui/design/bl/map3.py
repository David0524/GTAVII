import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from food import *
bpy.ops.wm.read_factory_settings(use_empty=True); BX=(-1500,760,-1900,280)
city(mat('b','#ff3d1c',.95),mat('g','#a81808',.9),mat('s','#d92d10',.95),mat('p','#ff7a50',1),BX)
red=mat('l','#fff6e6',.6,1.2); K=mat('k','#020202',1); ribbon(bway(60,-655),20,14,red,5)
G='gloock-400'
def lay(s,size,x,y,z=95,rot=0,m=K,sp=.9): return text(s,G,size,(x,y,z),(0,0,rot),m,'LEFT',sp,extrude=5)
lay('Chelsea',318,-985,130); lay('Flower',150,-560,425); lay('Market',150,-575,320)
lay('Penn',225,-985,560,110); lay('Station',145,-985,435,110)
lay('Herald',140,-545,765,120); lay('Square',140,-545,662,120)
lay('Madison',122,60,235,165); lay('Square',122,60,135,165)
world('#ffe6da',.7); sun(-62,32,3.6,(1,.93,.84),.8)
eye=(-255,-560,1330); to=(-255,370,0); camera(eye,to,38)
P={'player':(35,30,12),'corwin':(-232,655,12),'kaf':(-560,480,12),'fence':(-450,250,12),'ace':(60,230,12),'bond':(-520,900,12)}
json.dump(project(P),open(S+'out/map3.json','w')); render(S+'out/map3.png',int(sys.argv[1]),int(sys.argv[2]),look='AgX - Base Contrast',view='AgX',expo=.3)
