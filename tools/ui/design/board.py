from PIL import Image, ImageDraw, ImageFont
D='docs/ui/design/'; N=[('1','The Line','line'),('2','Lights On','lights'),('3','Big Type','type')]; S=['title','hud','map','shop']; w,h=1280,720; g=28; top=130
W=Image.new('RGB',(4*w+5*g,3*(h+top)+g),(18,18,20)); d=ImageDraw.Draw(W); f=ImageFont.truetype('ttf/figtree-700.ttf',58); f2=ImageFont.truetype('ttf/figtree-500.ttf',36)
for r,(k,n,slug) in enumerate(N):
    y=r*(h+top); d.text((g,y+42),f'{k}  {n}',font=f,fill=(245,240,230))
    for c,s in enumerate(S):
        im=Image.open(f'out/ui_{s}{k}.png').convert('RGB'); im.save(f'{D}{k}_{slug}_{s}.jpg',quality=90,subsampling=0); W.paste(im.resize((w,h),Image.LANCZOS),(g+c*(w+g),y+top))
W.save(D+'board.jpg',quality=88); print(W.size)
