import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from city import *
st=sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); BX=(-320,340,-420,180); C=(4,-95)
if st=='1':
    city(windows('#6f86a3',1,.8,.03),mat('g','#1c2a40',.7),mat('s','#3a4d69',.9),mat('p','#3f6b52',1),BX); ribbon(bway(12,-655),17,14,mat('l','#ffb200',.6,1.1),2); world('#86a2cf',.7); sun(-68,24,5,(1,.66,.4),1.5); ex=.3
if st=='2':
    city(windows('#2b3342',1,1.5,.05),mat('g','#0b0c10',.45),mat('s','#1b1c20',.8),mat('p','#0d1712',1),BX); lamps(lambda n:'Avenue' in n or n=='Broadway',mat('na','#ff9a3c',1,40),26,9,1.6,9,BX); lamps(lambda n:'Street' in n,mat('hg','#bfe8dc',1,20),34,5,1.3,8,BX); ribbon(bway(12,-655),6,46,mat('l','#ff2a3c',.4,14),5); world('#31447a',.5); ex=.3
if st=='3':
    city(mat('b','#ff3d1c',.95),mat('g','#a81808',.9),mat('s','#d92d10',.95),mat('p','#ff7a50',1),BX); ribbon(bway(12,-655),17,14,mat('l','#fff6e6',.6,1.2),2); world('#ffe6da',.7); sun(-62,34,3.6,(1,.93,.84),.8); ex=.3
cam=camera((C[0],-C[1]-70,900),(C[0],-C[1]+4,0),50); cam.data.type='ORTHO'; cam.data.ortho_scale=250
s=bpy.context.scene; 
def r():
    s.render.engine='CYCLES'
render_=render
import types
bpy.context.scene.render.resolution_x=480
src=open(S+'bl/city.py').read()
s.render.engine='CYCLES'; s.cycles.samples=40; s.cycles.use_denoising=True; s.render.resolution_x=s.render.resolution_y=640; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=ex; s.render.filepath=S+f'out/mini{st}.png'; s.render.threads_mode='FIXED'; s.render.threads=4; bpy.ops.render.render(write_still=True)
