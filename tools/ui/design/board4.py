from PIL import Image
D='docs/ui/design/'; N=['title1','hud1','map1','shop1','line_phone','t_paper','line_settings','line_saves','t_garage','t_wardrobe','t_passed','t_failed']; w,h,g=1120,630,24
W=Image.new('RGB',(3*w+4*g,4*h+5*g),(18,18,20))
for i,n in enumerate(N): W.paste(Image.open(f'out/ui_{n}.png').convert('RGB').resize((w,h),Image.LANCZOS),(g+i%3*(w+g),g+i//3*(h+g)))
W.save(D+'line4_board.jpg',quality=88)
for n in ('type','color'): Image.open(f'out/ui_study_{n}.png').convert('RGB').save(D+f'line4_{n}.jpg',quality=90)
