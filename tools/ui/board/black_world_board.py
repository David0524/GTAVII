"""The 1080p black world, built game vs dev server (engine a1cffb30, UI eec94bf5): five frames each, with the drawing
buffer size the rig dumped at each. ROOT= the checkout that filmed shots/bw.  python3 tools/ui/board/black_world_board.py
Writes docs/ui/black_world_dist_vs_dev.jpg."""
import os
from PIL import Image, ImageDraw, ImageFont
root = os.environ.get('ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
out_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
F = '/usr/share/fonts/truetype/liberation/LiberationSans-'
f_h, f_s, f_l = ImageFont.truetype(F + 'Bold.ttf', 30), ImageFont.truetype(F + 'Regular.ttf', 18), ImageFont.truetype(F + 'Bold.ttf', 20)
FR = [('4_police', 'Police filed'), ('5_searching', 'Searching'), ('5b_canvas', 'Searching, HUD hidden (bare canvas)'), ('6_failed', 'Failed'), ('7_passed', 'Passed')]
BUF = {'dist': ['1440×810 lit', '1296×729 BLACK', '1296×729 BLACK', '1007×566 card over black', '863×485 BLACK, no card'],
       'dev': ['1440×810 lit', '1440×810 lit', '1440×810 lit', '1296×729 card fading in', '863×485 card']}
pad, cw = 24, 640; ch = cw * 9 // 16
W = pad + len(FR) * (cw + pad); H = 150 + 2 * (ch + 90) + 60
page = Image.new('RGB', (W, H), (18, 18, 18)); d = ImageDraw.Draw(page)
d.text((pad, 24), 'The 1080p black world: built game vs dev server (same rig, same commit)', font=f_h, fill=(240, 240, 240))
d.text((pad, 66), 'tools/ui/periodReal.ts --only hd at UI eec94bf5 on engine a1cffb30 · 1920×1080 · autoq on · ?webgl=1 · SwiftShader WebGL. Labels: the drawing buffer at that frame, from the rig\'s dump. contextLost null and frame guard empty in every frame.', font=f_s, fill=(170, 170, 170))
d.text((pad, 96), 'Lit at 1440×810 on both; on the built game black from the first frame after AutoQuality\'s first resolution step (1296×729). The dev server had not stepped yet at Searching.', font=f_s, fill=(170, 170, 170))
for r, (tag, name) in enumerate([('dist', 'Built game (npm run build + vite preview)'), ('dev', 'Dev server (vite)')]):
    y = 150 + r * (ch + 90)
    d.text((pad, y - 30), name, font=f_l, fill=(240, 194, 58))
    for k, (n, lab) in enumerate(FR):
        x = pad + k * (cw + pad)
        f = os.path.join(root, 'shots/bw', f'{tag}_hd_{n}.png')
        if os.path.exists(f): page.paste(Image.open(f).convert('RGB').resize((cw, ch)), (x, y))
        black = 'black' in BUF[tag][k].lower()
        d.text((x, y + ch + 8), lab, font=f_l, fill=(240, 240, 240))
        d.text((x, y + ch + 34), BUF[tag][k], font=f_l, fill=(220, 90, 75) if black else (150, 200, 140))
out = os.path.join(out_root, 'docs/ui', 'black_world_dist_vs_dev.jpg'); page.save(out, quality=84); print(out)
