import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from city import *
bpy.ops.wm.read_factory_settings(use_empty=True); BX=(-1300,700,-1700,280)
city(windows('#2b3342',1,1.5,.07),mat('g','#0b0c10',.45),mat('s','#1b1c20',.8),mat('p','#0d1712',1),BX)
ave=lambda n:'Avenue' in n or n=='Broadway'
lamps(ave,mat('na','#ff9a3c',1,60),24,9,2.0,9,BX); lamps(lambda n:not ave(n),mat('hg','#bfe8dc',1,30),34,5,1.3,8,BX)
Q=bway(280,-660); ln=mat('l','#ff2a3c',.4,16); ribbon(Q,8,46,ln,7)
world('#31447a',.55)
eye=(-250,-640,760); to=(-170,330,0); camera(eye,to,31)
P={'player':(35,30,27),'corwin':(-232,655,27),'e26':(-93,262,27),'e28':(-150,410,27),'e30':(-205,560,27),'kaf':(-560,480,40),'fence':(-450,250,40),'ace':(60,230,40),'bond':(-520,900,40),'penn':(-600,760,40),'herald':(-330,860,40)}
json.dump(project(P),open(S+'out/map2.json','w')); render(S+'out/map2.png',int(sys.argv[1]),int(sys.argv[2]),expo=.3)
