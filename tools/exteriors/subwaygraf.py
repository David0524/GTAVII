"""Subway stair graffiti and signs (1024x512 RGBA, 4x2 cells of 256) for a 1974 BMT 23rd St (Broadway) stair, drawn as decals on
glazed white tile. Cells: 0 thin marker tag, 1 drippy red spray tag, 2 blue marker pair, 3 silver/black bubble name, 4 torn poster
in a metal frame, 5 green enamel "BMT / TO TRAINS" sign, 6 red enamel no-smoking/no-spitting sign, 7 scuffed painted EXIT arrow.
Invented tag names only (no real writers, brands or phone numbers). All art stays inside a 6 px margin per cell (mip bleed).
  python3 -I tools/exteriors/subwaygraf.py -> public/textures/exteriors/signs/subwaygraf.png"""
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
FD = '/usr/share/fonts/truetype/dejavu/'; FL = '/usr/share/fonts/truetype/liberation/'; FF = '/usr/share/fonts/truetype/freefont/'
rnd = random.Random(1974)
M = 6
def font(p, s): return ImageFont.truetype(p, s)
def fit(text, p, w, s):
    while s > 10 and font(p, s).getbbox(text)[2] > w: s -= 2
    return font(p, s)
def glyphs(text, f, x, y, jit, rotj, track=0.0):
    out = []
    for ch in text:
        out.append((ch, x + rnd.uniform(-jit, jit), y + rnd.uniform(-jit, jit), rnd.uniform(-rotj, rotj)))
        x += f.getlength(ch) * (1 + track)
    return out
def render(items, f, skew, col, sw=0, scol=None):
    """letters one at a time, sheared and turned individually so the hand shows"""
    lay = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); S = int(f.size * 2.2); o = S // 4
    for ch, x, y, r in items:
        t = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((o, o), ch, font=f, fill=col, stroke_width=sw, stroke_fill=scol or col)
        t = t.transform((S, S), Image.AFFINE, (1, skew, -skew * S / 2, 0, 1, 0), Image.BICUBIC).rotate(r, resample=Image.BICUBIC)
        lay.alpha_composite(t, (int(x - o), int(y - o))) if 0 <= x - o and 0 <= y - o and x - o + S <= 256 and y - o + S <= 256 else paste(lay, t, int(x - o), int(y - o))
    return lay
def paste(lay, t, x, y):
    big = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); big.alpha_composite(t, (x + 128, y + 128)); lay.alpha_composite(big.crop((128, 128, 384, 384)))
def curve(d, pts, w, col, n=40):
    """Catmull-Rom-ish smooth stroke through points (marker flourishes)"""
    P = [pts[0]] + pts + [pts[-1]]; line = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n; a, b, c, e = P[i - 1], P[i], P[i + 1], P[i + 2]
            line.append(tuple(0.5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + e[j]) * t ** 3) for j in (0, 1)))
    d.line(line, fill=col, width=w, joint='curve')
    for q in (line[0], line[-1]): d.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=col)
def star(d, cx, cy, r, col):
    d.polygon([(cx + (r if i % 2 == 0 else r * .42) * math.sin(i * math.pi / 5), cy - (r if i % 2 == 0 else r * .42) * math.cos(i * math.pi / 5)) for i in range(10)], fill=col)
def finish(lay, ang, blur, name):
    lay = lay.rotate(ang, resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))
    a = lay.getchannel('A'); a = ImageChops.multiply(a, Image.new('L', (256, 256), 0).copy()) if 0 else a
    m = Image.new('L', (256, 256), 0); ImageDraw.Draw(m).rectangle([M, M, 255 - M, 255 - M], fill=255)
    lay.putalpha(ImageChops.multiply(a, m))
    return lay
def drips(lay, col, n, lo, hi):
    a = lay.getchannel('A'); d = ImageDraw.Draw(lay); bb = a.getbbox()
    for x in range(bb[0] + 6, bb[2] - 6, 5):
        if rnd.random() < n:
            b = a.crop((x, 0, x + 1, 256)).getbbox()
            if not b: continue
            y0 = b[3] - 3; L = rnd.randint(lo, hi); w = rnd.choice([2, 3, 3])
            if y0 + L > 256 - M - 4: L = 256 - M - 4 - y0
            if L < 4: continue
            d.line([x, y0, x + rnd.choice([0, 0, 1]), y0 + L], fill=col, width=w); d.ellipse([x - w, y0 + L - w, x + w, y0 + L + w], fill=col)
def coverage(lay): return sum(lay.getchannel('A').point(lambda v: 255 * (v > 40)).histogram()[255:]) / 65536.0
cells = []
# 0: thin black felt-marker tag, flourish underline, crown
f = font(FL + 'LiberationSerif-Italic.ttf', 54); it = glyphs('DINO 109', f, 24, 94, 2.5, 5, -0.03)
l = render(it, f, 0.18, (24, 24, 28, 255), 1); d = ImageDraw.Draw(l)
curve(d, [(16, 170), (70, 182), (150, 166), (228, 160), (236, 142), (222, 138), (222, 156), (200, 178)], 3, (24, 24, 28, 255))
for cx, cy in ((56, 60), (96, 54), (136, 60)): d.line([cx, cy + 14, cx, cy - 2], fill=(24, 24, 28, 255), width=3)
d.polygon([(40, 78), (46, 48), (68, 66), (96, 38), (124, 66), (146, 48), (152, 78)], outline=(24, 24, 28, 255), fill=None, width=3)
star(d, 214, 66, 14, (24, 24, 28, 255))
cells.append(finish(l, -4, 0.7, 'a'))
# 1: drippy red spray
f = font(FL + 'LiberationSans-BoldItalic.ttf', 50); it = glyphs('SLICK 72', f, 20, 92, 3, 6)
l = render(it, f, 0.12, (205, 25, 25, 255), 2); halo = l.filter(ImageFilter.GaussianBlur(3)); halo.putalpha(halo.getchannel('A').point(lambda v: v // 3))
base = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); base.alpha_composite(halo); base.alpha_composite(l); drips(base, (205, 25, 25, 255), 0.45, 12, 50)
d = ImageDraw.Draw(base); curve(d, [(20, 176), (100, 188), (200, 174)], 4, (205, 25, 25, 255))
cells.append(finish(base, -3, 0.8, 'b'))
# 2: blue marker, two small tags overlapping
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
for txt, p, s, x, y, ang, col in (('MIKE 4', FL + 'LiberationSans-BoldItalic.ttf', 56, 22, 50, 8, (30, 50, 170, 255)), ('KOOL ACE', FF + 'FreeSerifBoldItalic.ttf', 58, 18, 128, -9, (45, 95, 205, 255))):
    f = fit(txt, p, 210, s); t = render(glyphs(txt, f, x, y, 2.5, 6), f, 0.16, col, 1); l.alpha_composite(t.rotate(ang, resample=Image.BICUBIC))
d = ImageDraw.Draw(l); curve(d, [(30, 216), (110, 196), (220, 226)], 3, (30, 50, 170, 255)); star(d, 218, 40, 11, (30, 50, 170, 255))
cells.append(finish(l, 0, 0.7, 'c'))
# 3: silver/black outline bubble name
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
for txt, s, x, y, col in (('TITO', 96, 30, 24, 0), ('163', 96, 44, 128, 0)):
    f = fit(txt, FD + 'DejaVuSans-Bold.ttf', 170, s); it = glyphs(txt, f, x, y, 3, 4, 0.02)
    sh = render([(c, a + 5, b + 5, r) for c, a, b, r in it], f, 0.1, (20, 20, 22, 255), 6); l.alpha_composite(sh)
    l.alpha_composite(render(it, f, 0.1, (10, 10, 12, 255), 6)); l.alpha_composite(render(it, f, 0.1, (205, 210, 216, 255), 0))
cells.append(finish(l, -3, 0.8, 'd'))
# 4: torn poster in a thin dark metal frame
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l)
d.rectangle([M, M, 255 - M, 255 - M], fill=(52, 55, 58, 255)); d.rectangle([M + 1, M + 1, 254 - M, 254 - M], outline=(112, 116, 120, 255))
d.rectangle([M + 7, M + 7, 248 - M, 248 - M], fill=(0, 0, 0, 0))
p = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); pd = ImageDraw.Draw(p)
pd.rectangle([14, 14, 241, 241], fill=(228, 210, 152, 255))
st = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); sdr = ImageDraw.Draw(st)
for _ in range(40):
    x, y, r = rnd.randint(14, 241), rnd.randint(14, 241), rnd.randint(6, 26); sdr.ellipse([x - r, y - r, x + r, y + r], fill=(190, 150, 90, 22))
st = st.filter(ImageFilter.GaussianBlur(5)); p.alpha_composite(st)
pd.rectangle([14, 14, 241, 241], outline=(190, 160, 100, 255), width=2)
f = fit('SEE NEW YORK', FL + 'LiberationSans-Bold.ttf', 205, 40); pd.text((24, 22), 'SEE NEW YORK', font=f, fill=(120, 45, 35, 215))
f = fit('BY SUBWAY \u00b7', FL + 'LiberationSans-Bold.ttf', 200, 40); pd.text((24, 62), 'BY SUBWAY \u00b7', font=f, fill=(120, 45, 35, 215))
pd.rectangle([14, 108, 241, 150], fill=(150, 70, 45, 200)); sky = [(14, 150)]; x = 14
while x < 241:
    h = rnd.randint(12, 38); w = rnd.randint(10, 20); sky += [(x, 150 - h), (x + w, 150 - h)]; x += w
sky += [(241, 150)]; pd.polygon(sky, fill=(70, 40, 35, 215))
f = font(FL + 'LiberationSans-Bold.ttf', 56); pd.text((24, 162), '35\u00a2', font=f, fill=(120, 45, 35, 215))
gap = [(241, 96)]; n = 9
for i in range(n + 1):
    t = i / n; gap.append((241 - 125 * t + rnd.randint(-9, 9), 96 + 145 * t + rnd.randint(-9, 9)))
gap += [(241, 241)]; gm = Image.new('L', (256, 256), 0); ImageDraw.Draw(gm).polygon(gap, fill=255)
ImageDraw.Draw(gm).polygon([(14, 14), (40, 14), (14, 34 + rnd.randint(-3, 3))], fill=255)
edge = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); ImageDraw.Draw(edge).line(gap[1:-1], fill=(244, 236, 206, 255), width=5, joint='curve')
paper = Image.composite(Image.new('RGBA', (256, 256), (0, 0, 0, 0)), p, gm)
edge = Image.composite(Image.new('RGBA', (256, 256), (0, 0, 0, 0)), edge, gm.filter(ImageFilter.MinFilter(5)))
l.alpha_composite(paper); l.alpha_composite(edge)
fr = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); fd = ImageDraw.Draw(fr)
fd.rectangle([M, M, 255 - M, 255 - M], outline=(52, 55, 58, 255), width=7); fd.rectangle([M + 1, M + 1, 254 - M, 254 - M], outline=(112, 116, 120, 255))
l.alpha_composite(fr); cells.append(finish(l, 0, 0.4, 'e'))
def enamel(box, bg, lines, fnt, rad, rim):
    l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l); x0, y0, x1, y1 = box
    d.rounded_rectangle(box, rad, fill=bg + (255,)); d.rounded_rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], rad, outline=rim + (255,), width=2)
    d.rounded_rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], rad - 4, outline=(240, 240, 236, 255), width=3)
    for text, cy, s in lines:
        f = fit(text, fnt, x1 - x0 - 36, s); b = f.getbbox(text); d.text(((x0 + x1) / 2 - (b[0] + b[2]) / 2, cy - (b[1] + b[3]) / 2), text, font=f, fill=(244, 244, 240, 255))
    for _ in range(22):  # wear and rust specks, heavier toward the edges
        a = rnd.uniform(0, 6.283); r = rnd.uniform(.35, 1.0) ** .5
        x = (x0 + x1) / 2 + math.cos(a) * r * (x1 - x0) / 2; y = (y0 + y1) / 2 + math.sin(a) * r * (y1 - y0) / 2; s = rnd.uniform(.8, 1.6)
        d.ellipse([x - s, y - s, x + s, y + s], fill=rnd.choice([(150, 120, 90, 170), (230, 230, 226, 130), (60, 60, 56, 120)]))
    m = Image.new('L', (256, 256), 0); md = ImageDraw.Draw(m); md.rounded_rectangle(box, rad, fill=255)
    for _ in range(14):  # chips along the rim
        a = rnd.choice([0, 1, 2, 3]); t = rnd.random(); s = rnd.uniform(2, 5)
        x, y = [(x0 + t * (x1 - x0), y0), (x0 + t * (x1 - x0), y1), (x0, y0 + t * (y1 - y0)), (x1, y0 + t * (y1 - y0))][a]
        md.ellipse([x - s, y - s, x + s, y + s], fill=0)
    l.putalpha(ImageChops.multiply(l.getchannel('A'), m)); return l
cells.append(finish(enamel((12, 40, 244, 216), (22, 88, 58), [('BMT', 94, 84), ('\u2193 TO TRAINS', 168, 40)], FD + 'DejaVuSans-Bold.ttf', 18, (10, 40, 26)), 0, 0.4, 'f'))
cells.append(finish(enamel((30, 62, 226, 194), (186, 30, 32), [('NO SMOKING', 106, 30), ('NO SPITTING', 150, 30)], FL + 'LiberationSans-Bold.ttf', 12, (100, 14, 16)), 0, 0.4, 'g'))
# 7: scuffed hand-painted arrow and EXIT, black paint
l = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(l); ink = (18, 18, 20, 255)
pts = [(24, 88), (84, 44), (84, 72), (228, 72), (228, 106), (84, 106), (84, 134)]
d.polygon([(x + rnd.uniform(-3, 3), y + rnd.uniform(-3, 3)) for x, y in pts], fill=ink)
f = font(FL + 'LiberationSans-Bold.ttf', 76); l.alpha_composite(render(glyphs('EXIT', f, 28, 148, 3, 5, 0.04), f, 0.06, ink, 1))
drips(l, ink, 0.12, 6, 26)
sc = Image.new('L', (256, 256), 255); sd = ImageDraw.Draw(sc)
for _ in range(34):
    x, y = rnd.randint(14, 240), rnd.randint(40, 230); sd.line([x, y, x + rnd.randint(-22, 22), y + rnd.randint(-5, 5)], fill=0, width=rnd.randint(1, 3))
for _ in range(30):
    x, y, r = rnd.randint(14, 240), rnd.randint(40, 230), rnd.uniform(1, 3); sd.ellipse([x - r, y - r, x + r, y + r], fill=0)
l.putalpha(ImageChops.multiply(l.getchannel('A'), sc)); cells.append(finish(l, -2, 0.8, 'h'))
img = Image.new('RGBA', (1024, 512), (0, 0, 0, 0))
for i, c in enumerate(cells):
    img.alpha_composite(c, ((i % 4) * 256, (i // 4) * 256))
    print(i, 'bbox', c.getchannel('A').getbbox(), 'ink %.0f%%' % (100 * coverage(c)))
out = os.path.join(os.path.dirname(__file__), '../../public/textures/exteriors/signs/subwaygraf.png'); img.save(out); print(out)
if os.environ.get('SUBWAYGRAF_PREVIEW'):
    bg = Image.new('RGBA', img.size, (0xd8, 0xd4, 0xcc, 255)); bg.alpha_composite(img); bg.save(os.environ['SUBWAYGRAF_PREVIEW'])
