from PIL import Image
D='docs/ui/design/'; N=['t_call','t_paper','t_photo','t_wardrobe','t_garage','line_fight','t_passed','t_failed']; w,h,g=960,540,20
W=Image.new('RGB',(2*w+3*g,4*h+5*g),(18,18,20))
for i,n in enumerate(N):
    a=Image.open(f'out/ui_{n}.png').convert('RGB').resize((w,h),Image.LANCZOS); W.paste(a,(g+i%2*(w+g),g+i//2*(h+g)))
W.save(D+'line3_board.jpg',quality=88)
for n in ('garage','wardrobe'): Image.open(f'out/ui_t_{n}.png').convert('RGB').resize((1280,720),Image.LANCZOS).save(D+f'line3_{n}.jpg',quality=88)
