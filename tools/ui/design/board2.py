from PIL import Image
D='docs/ui/design/'
N=[('title1','title'),('hud1','play'),('line_fight','fight'),('map1','map'),('shop1','shop'),('line_phone','phone'),('line_settings','settings'),('line_saves','saves'),('line_pad_hud','controller_play'),('line_pad_map','controller_map'),('line_pad_shop','controller_shop')]
S=['title','play','fight','controller_map','controller_shop','phone','settings','saves','controller_play']; im={}
for f,n in N: im[n]=Image.open(f'out/ui_{f}.png').convert('RGB'); im[n].save(f'{D}line2_{n}.jpg',quality=90,subsampling=0)
w,h,g=1280,720,28; W=Image.new('RGB',(3*w+4*g,3*h+4*g),(18,18,20))
for i,n in enumerate(S): W.paste(im[n].resize((w,h),Image.LANCZOS),(g+i%3*(w+g),g+i//3*(h+g)))
W.save(D+'line2_board.jpg',quality=88)
d=Image.new('RGB',(1280,1440)); d.paste(im['play'].resize((1280,720),Image.LANCZOS),(0,0)); d.paste(im['fight'].resize((1280,720),Image.LANCZOS),(0,720)); d.save('t.png')
