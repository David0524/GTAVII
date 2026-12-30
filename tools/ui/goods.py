"""Pictures of the goods that are not food, for the shop screen: small models in the studio of food's item pictures
(claude/food-74 tools/food/items.py: same camera, light, ground and tone), rendered by Blender's path tracer. Labels are
drawn here in our own faces with narrative's brands (content/brands.json).
  python goods.py <repo root> <out dir> [size] [item ...]        (needs bpy, numpy, pillow, fonttools, brotli)"""
import sys, os, math, tempfile, random, bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
root, out = sys.argv[1:3]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 384; want = sys.argv[4:]; os.makedirs(out, exist_ok=True)
TMP = tempfile.mkdtemp(); FACES = {'sans': 'T74Heros-700', 'plain': 'T74Heros-400', 'cond': 'T74HerosCn-700', 'serif': 'T74Schola-700', 'book': 'T74Schola-400', 'italic': 'T74Schola-400i', 'script': 'T74Cursor-400', 'black': 'LibreFranklin-500-900'}
def face(n, px, w=900):
    p = f'{TMP}/{n}.ttf'
    if not os.path.exists(p): f = TTFont(f'{root}/public/fonts/{FACES[n]}.woff2'); f.flavor = None; f.save(p)
    f = ImageFont.truetype(p, px)
    if n == 'black':
        try: f.set_variation_by_axes([w])
        except Exception: pass
    return f
class Art:
    """a label: drawn in millimeters, 12 pixels each"""
    K = 12
    def __init__(s, w, h, bg): s.w, s.h = w, h; s.im = Image.new('RGB', (round(w * s.K), round(h * s.K)), bg); s.d = ImageDraw.Draw(s.im)
    def rect(s, x, y, w, h, c, r=0): k = s.K; s.d.rounded_rectangle((x * k, y * k, (x + w) * k, (y + h) * k), r * k, fill=c); return s
    def oval(s, x, y, rx, ry, c, line=None, lw=0): k = s.K; s.d.ellipse(((x - rx) * k, (y - ry) * k, (x + rx) * k, (y + ry) * k), fill=c, outline=line, width=round(lw * k)); return s
    def poly(s, pts, c): s.d.polygon([(x * s.K, y * s.K) for x, y in pts], fill=c); return s
    def line(s, pts, c, w): s.d.line([(x * s.K, y * s.K) for x, y in pts], fill=c, width=max(1, round(w * s.K)), joint='curve'); return s
    def text(s, x, y, t, f, mm, c, fit=0, anchor='mm', turn=0):
        px = round(mm * s.K); F = face(f, px)
        while fit and F.getlength(t) > fit * s.K and px > 6: px -= 2; F = face(f, px)
        if turn:
            b = F.getbbox(t); q = Image.new('L', (b[2] + 8, b[3] + 8)); ImageDraw.Draw(q).text((4, 4), t, font=F, fill=255); q = q.rotate(turn, expand=True, resample=Image.BICUBIC); s.im.paste(Image.new('RGB', q.size, c), (round(x * s.K - q.width / 2), round(y * s.K - q.height / 2)), q)
        else: s.d.text((x * s.K, y * s.K), t, font=F, fill=c, anchor=anchor)
        return s
    def lines(s, x, y, w, h, n, c='#55504a', seed=1):
        R = random.Random(seed); k = s.K
        for i in range(n): yy = (y + i * h / n) * k; s.d.rectangle((x * k, yy, (x + w * (1 if (i + 1) % 7 else R.uniform(.4, .8))) * k, yy + h / n * k * .42), fill=c)
        return s
    def save(s, n): p = f'{TMP}/{n}_{random.random()}.png'; s.im.save(p); return p
def mat(c, rough=.6, metal=0, img=None, trans=0, ior=1.45, bump=0, bscale=200, coat=0, sss=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; I = b.inputs
    if isinstance(c, str): c = tuple((int(c[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
    I['Base Color'].default_value = (*c, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .12
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.006, .003, .002)
    if img: i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(img); t.links.new(i.outputs[0], I['Base Color'])
    if bump: n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 6; q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .0008; co = t.nodes.new('ShaderNodeTexCoord'); t.links.new(co.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], q.inputs['Height']); t.links.new(q.outputs[0], I['Normal'])
    return m
def link(me, m, at=(0, 0, 0), rot=(0, 0, 0), smooth=True, n='o'):
    o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.location = at; o.rotation_euler = rot
    if smooth: me.shade_smooth()
    return o
def bevel(o, w, seg=3): b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True; return o
def box(w, d, h, m, at=(0, 0, 0), rot=(0, 0, 0), r=.0006, seg=3):
    """w along x, d along y, standing on z = 0 of `at`"""
    me = bpy.data.meshes.new('b'); B = bmesh.new(); bmesh.ops.create_cube(B, size=1); bmesh.ops.scale(B, vec=(w, d, h), verts=B.verts); bmesh.ops.translate(B, vec=(0, 0, h / 2), verts=B.verts); B.to_mesh(me); B.free(); return bevel(link(me, m, at, rot), r, seg)
def grid(fn, m, nu=40, nv=40, at=(0, 0, 0), rot=(0, 0, 0), thick=0):
    """fn(u, v) -> point; the picture lies on it with (0,0) at its lower left"""
    me = bpy.data.meshes.new('g'); V = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me.from_pydata(V, [], F); uv = me.uv_layers.new().data
    for p in me.polygons:
        for l in p.loop_indices: k = me.loops[l].vertex_index; uv[l].uv = ((k % (nu + 1)) / nu, (k // (nu + 1)) / nv)
    o = link(me, m, at, rot)
    if thick: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = -1
    return o
def label(w, h, img, at, rot=(0, 0, 0), rough=.45, coat=0): return grid(lambda u, v: ((u - .5) * w, (v - .5) * h, 0), mat('#ffffff', rough, img=img, coat=coat), 1, 1, at, rot)
FRONT = (math.pi / 2, 0, 0)
def lathe(prof, m, seg=96, at=(0, 0, 0), rot=(0, 0, 0), turn=0):
    """profile of (radius, height), millimeters; the picture runs once round, `turn` (0..1) is what faces the camera's left edge"""
    P = [(r / 1000, z / 1000) for r, z in prof]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + math.dist(a, b))
    n = len(P) - 1; me = bpy.data.meshes.new('l'); V = [(r * math.cos(t), r * math.sin(t), z) for r, z in P for t in [(i / seg + turn) * 2 * math.pi - math.pi / 2 - math.pi for i in range(seg + 1)]]
    F = [(j * (seg + 1) + i, j * (seg + 1) + i + 1, (j + 1) * (seg + 1) + i + 1, (j + 1) * (seg + 1) + i) for j in range(n) for i in range(seg)]; me.from_pydata(V, [], F); uv = me.uv_layers.new().data
    for p in me.polygons:
        for l in p.loop_indices: k = me.loops[l].vertex_index; uv[l].uv = ((k % (seg + 1)) / seg, L[k // (seg + 1)] / L[-1])
    o = link(me, m, at, rot); w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-6; e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38); return o
def tube(pts, r, m, at=(0, 0, 0), rot=(0, 0, 0), res=6, closed=False, taper=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; s = c.splines.new('NURBS' if len(pts) > 3 else 'POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed; s.resolution_u = 12
    if len(pts) > 3: s.use_endpoint_u = not closed; s.order_u = 3
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper[i] if taper else 1
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.location = at; o.rotation_euler = rot; return o
def blob(r, m, at, sc=(1, 1, 1), rot=(0, 0, 0), rough=0, seed=0, sub=4):
    me = bpy.data.meshes.new('s'); B = bmesh.new(); bmesh.ops.create_icosphere(B, subdivisions=sub, radius=r)
    if rough:
        from mathutils import noise
        for v in B.verts: v.co *= 1 + rough * noise.noise(v.co / r * 1.6 + Vector((seed, seed * 2.3, 0))) + rough * .4 * noise.noise(v.co / r * 4 + Vector((0, seed, 0)))
    bmesh.ops.scale(B, vec=sc, verts=B.verts); B.to_mesh(me); B.free(); return link(me, m, at, rot)
glass = lambda tint='#ffffff', rough=.0: mat(tint, rough, trans=1, ior=1.5)
STEEL = lambda r=.28: mat((.62, .62, .61), r, 1)
# ---------------------------------------------------------------- the goods
def newspaper():
    a = Art(290, 185, '#d9d2c0'); a.text(145, 17, 'The Daily Ticker', 'serif', 25, '#1d1b19', 270); a.line([(8, 32), (282, 32)], '#1d1b19', .5).line([(8, 39), (282, 39)], '#1d1b19', .5)
    a.text(10, 35.6, 'New York', 'book', 4.4, '#1d1b19', anchor='lm').text(145, 35.6, 'Friday, July 5, 1974', 'book', 4.4, '#1d1b19').text(280, 35.6, '15 cents', 'book', 4.4, '#1d1b19', anchor='rm')
    a.text(145, 58, 'LONGEST DAY,', 'cond', 30, '#141311', 272).text(145, 86, 'SHORTEST FUSE', 'cond', 30, '#141311', 272)
    a.rect(100, 106, 100, 72, '#8c867b').rect(100, 106, 100, 28, '#b9b2a4')
    for i, (x, h) in enumerate([(102, 40), (114, 52), (126, 34), (139, 60), (153, 45), (166, 55), (181, 38)]): a.rect(x, 178 - h, 11, h, ['#4b4741', '#36332f', '#57524b'][i % 3]); [a.rect(x + 1.6 + c * 3, 180 - h + r * 4, 1.4, 2, '#cfc8b8' if (c * r + i) % 3 == 0 else '#6b655c') for c in range(3) for r in range(int(h / 4) - 1)]
    for x, s in ((8, 1), (54, 2), (206, 3), (246, 4)): a.lines(x, 107, 38 if x > 200 else 40, 74, 26, seed=s)
    m = mat('#ffffff', .92, img=a.save('news')); p = mat('#cfc7b3', .95); w, d = .29, .185
    f = lambda z, dx=0: (lambda u, v: ((u - .5) * w + dx, (v - .5) * d, z + .0022 * math.sin(u * 5.2 + .6) * (1 - v * .4) + .004 * max(0, u - .82) ** 1 * 5 * v))
    for i in range(9): grid(f(.001 + i * .0012, (i % 3) * .0007), p, 40, 12, thick=.0005)
    grid(f(.0125), m, 60, 20, thick=.0004); r = .0068  # the fold faces the reader
    grid(lambda u, v: ((u - .5) * w, -d / 2 - math.sin(v * math.pi) * .0055, .0066 + .0022 * math.sin(u * 5.2 + .6) * .9 * v - math.cos(v * math.pi) * .0062), p, 60, 12)
def street_map():
    a = Art(98, 215, '#e9dfc4'); a.rect(0, 0, 98, 64, '#23456b').text(49, 18, 'STREET MAP', 'cond', 17, '#f3ead2', 88).text(49, 34, 'OF', 'serif', 6, '#f3ead2').text(49, 49, 'MANHATTAN', 'cond', 17, '#f0b83c', 88)
    a.rect(6, 70, 86, 122, '#a9c4cf'); a.poly([(30, 74), (62, 70.5), (72, 92), (70, 130), (60, 172), (46, 190), (36, 180), (30, 140), (26, 100)], '#f3ecd8')
    for i in range(17): y = 78 + i * 5.8; a.line([(27.5 + i * .4, y + 4), (71 - max(0, i - 8) * 1.5, y - 1)], '#b9a98a', .35)
    for i in range(6): x = 34 + i * 6.4; a.line([(x - 2, 78), (x + 2 - i * .8, 172)], '#b9a98a', .5)
    a.line([(33, 74), (46, 110), (49, 150), (50, 186)], '#c23b2a', 1.1).rect(43, 92, 13, 17, '#8fae74').text(49, 203, 'SUBWAYS · BUSES · HOUSE NUMBERS', 'cond', 5, '#23456b', 88); im = a.save('map')
    e = mat('#e6dcc4', .85); inner = Art(98, 215, '#efe7d2'); R = random.Random(4)
    for i in range(26): inner.line([(0, i * 8.6 + 3), (98, i * 8.6 - 2)], '#c7b894', .5)
    for i in range(7): inner.line([(i * 15 + 2, 0), (i * 15 + 5, 215)], '#d08a4c' if i % 3 == 0 else '#c7b894', 1.1 if i % 3 == 0 else .6)
    inner.rect(34, 60, 28, 62, '#a9c08d'); ii = mat('#ffffff', .85, img=inner.save('in')); W, H = .098, .215
    for i in range(7): z = .0012 + i * .0013; box(W, H, .0007, e, (0, 0, z), r=.0002, seg=1); 
    grid(lambda u, v: ((u - .5) * W, (v - .5) * H, .0112 + .0012 * math.sin(v * 3)), mat('#ffffff', .6, img=im), 10, 20, thick=.0004)
    # two leaves pulled open to the right, standing like a fan
    grid(lambda u, v: (W / 2 + u * W * .93, (v - .5) * H, .0105 + math.sin(u * math.pi * .5) * .034), ii, 12, 4, thick=.0003); grid(lambda u, v: (W / 2 + W * .93 + u * W * .93, (v - .5) * H, .0445 - u * .036), ii, 12, 4, thick=.0003)
def cigarettes():
    a = Art(55, 86, '#f1ede2'); a.poly([(0, 0), (55, 0), (55, 30), (27.5, 46), (0, 30)], '#b3261f'); a.oval(27.5, 24, 11, 11, '#f1ede2').oval(27.5, 24, 9.4, 9.4, '#b3261f').oval(27.5, 24, 6.2, 5.4, '#f1ede2').oval(30, 23, 2, 2, '#2a211c').line([(20, 17), (35, 17)], '#2a211c', 1.6).rect(24, 12.5, 7, 4.6, '#2a211c', 1.4)
    a.text(27.5, 58, 'Marlbrawl', 'serif', 11.5, '#1c1815', 50).text(27.5, 68, 'FILTER CIGARETTES', 'sans', 3.4, '#1c1815').text(27.5, 78.5, 'SMOKE FIRST, SWING LATER', 'cond', 3, '#7d1a15'); W, D, H = .055, .023, .086
    body = mat('#ece7da', .32, coat=.7); box(W, D, H, body, r=.0014); label(W - .0012, H - .0012, a.save('cig'), (0, -D / 2 - .00015, H / 2), FRONT, .3, .8)
    s = Art(23, 86, '#b3261f'); s.text(11.5, 43, 'Marlbrawl', 'serif', 9, '#f1ede2', turn=90); label(D - .001, H - .002, s.save('cs'), (W / 2 + .00015, 0, H / 2), (math.pi / 2, 0, math.pi / 2), .3, .8)
    box(.02, .0235, .0004, mat('#3f6a86', .7), (0, 0, H + .0002), r=.0001); box(.0205, D + .0006, .012, mat('#3f6a86', .7), (0, 0, H - .012), r=.0002)
    w, f = mat('#f4f1ea', .8), mat('#c98a4a', .75)
    for x, y, h in ((-.019, -.004, .021), (-.0195, .0045, .012)): lathe([(0, 0), (3.95, 0), (3.95, h * 1000 - 14)], w, 32, (x, y, H - .002)); lathe([(4, 0), (4, 14 + 2), (0, 16)], f, 32, (x, y, H - .002 + h - .015))
    lathe([(0, 0), (3.95, 0), (3.95, 62)], w, 32, (.012, -.036, .004), (0, math.pi / 2, .35)); lathe([(4, 0), (4, 21), (0, 21)], f, 32, (.012 + .062 * math.cos(.35), -.036 + .062 * math.sin(.35), .004), (0, math.pi / 2, .35))
def wrapper(w, d, h, art, rough=.3, metal=.0, crimp=.09, rot=.25, puff=1.):
    from mathutils import noise
    def f(side):
        def g(u, v):
            e = min(u, 1 - u) / crimp; k = min(1, max(0, e)); k = k * k * (3 - 2 * k); s = math.sin(v * math.pi); x, y = (u - .5) * w, (v - .5) * d * (1 - .05 * k); n = noise.noise(Vector((u * 9, v * 5, side * 3.))) * .0011 * k
            z = h / 2 * k * (max(s, 0) ** (.42 / puff)) + n + (.0005 * math.sin(v * 95) if e < 1 else 0) * (1 - k); return (x, y, h / 2 + .001 + side * z)
        return g
    i = art.save('w'); grid(f(1), mat('#ffffff', rough, metal, img=i, coat=.12), 120, 70, rot=(0, 0, rot)); grid(f(-1), mat('#b9b2a6', .4), 60, 30, rot=(0, 0, rot))
def candy_bar():
    a = Art(150, 48, '#5b2414'); a.rect(12, 0, 126, 48, '#6d2b17').rect(12, 5, 126, 1.6, '#e8b94a').rect(12, 41.4, 126, 1.6, '#e8b94a').text(75, 21, 'Almond Chief', 'black', 21, '#f4e6c4', 112).text(75, 36, 'MILK CHOCOLATE · NET WT. 1 1/8 OZ.', 'cond', 5, '#e8b94a', 100); wrapper(.15, .048, .013, a, .42, crimp=.07)
def magazine():
    a = Art(128, 184, '#d8452c'); a.rect(0, 0, 128, 38, '#f2c230').text(64, 19.5, 'Tele-Week', 'black', 25, '#1b1a18', 118).rect(0, 38, 128, 6, '#1b1a18').text(64, 41, 'LOCAL PROGRAMS · JULY 6-12 · 15¢', 'cond', 4.4, '#f2ede0')
    a.oval(64, 118, 46, 46, '#e9643c').rect(24, 82, 80, 60, '#3a2a20', 9).rect(30, 88, 56, 48, '#a9c3bd', 14).oval(94, 100, 4.4, 4.4, '#d9c9a4').oval(94, 114, 4.4, 4.4, '#d9c9a4').line([(56, 82), (42, 58)], '#1b1a18', 1.2).line([(66, 82), (86, 56)], '#1b1a18', 1.2).line([(34, 142), (28, 156)], '#3a2a20', 2.6).line([(94, 142), (100, 156)], '#3a2a20', 2.6)
    a.poly([(46, 134), (46, 116), (52, 108), (60, 108), (66, 116), (66, 134)], '#4d6f8c').oval(56, 102, 7, 8, '#c99a78').text(64, 169, 'SUMMER RERUNS:', 'sans', 8, '#f7efdb', 116).text(64, 178, 'the ones worth staying in for', 'italic', 6.4, '#f7efdb', 116); W, H = .128, .184; p = mat('#e4decf', .9); c = lambda z: (lambda u, v: ((u - .5) * W, (v - .5) * H, z + .010 * max(0, u - .45) ** 2 + .0015 * math.sin(v * 3)))
    for i in range(6): grid(c(.0006 + i * .0007), p, 30, 10, thick=.0004)
    grid(c(.0052), mat('#ffffff', .42, img=a.save('mag'), coat=.08), 40, 30, thick=.0003)
def soda():
    C = 2 * math.pi * 33; a = Art(C, 110, '#b81f22')
    for k in (0, .5): x = C * (.25 + k); a.oval(x, 52, 33, 33, '#f6f1e6').oval(x, 52, 31, 31, '#b81f22'); a.text(x, 43, 'Cola-', 'italic', 18, '#f6f1e6').text(x, 62, 'Coma', 'italic', 20, '#f6f1e6').line([(x - 24, 75), (x - 8, 79), (x + 10, 76), (x + 25, 71)], '#f6f1e6', 1.4).text(x, 98, 'Wake up later', 'italic', 7, '#f6f1e6')
    a.text(0, 40, '12 FL. OZ.', 'cond', 6, '#f6f1e6').text(C / 2, 60, '12 FL. OZ.', 'cond', 6, '#f6f1e6'); al = STEEL(.24)
    lathe([(33, 0), (33, 110)], mat('#ffffff', .3, .25, img=a.save('soda'), coat=.5), at=(0, 0, .005), turn=-.19); lathe([(0, 1.5), (28, 1.5), (30, 0), (32, 2), (33, 5)], al); lathe([(33, 115), (31.4, 118.5), (31.8, 120.6), (30.4, 121), (29.6, 118), (0, 118)], al)
    tube([(0, -.012, .1192), (.004, -.004, .1192), (.004, .010, .1192), (-.004, .010, .1192), (-.004, -.004, .1192)], .0004, STEEL(.4), closed=True); tube([(.008 * math.cos(t), .012 + .010 * math.sin(t), .1202 + .003 * (1 + math.sin(t))) for t in [i * math.pi / 5 for i in range(10)]], .0012, al, closed=True); lathe([(0, 1.4), (2.6, 1.2), (3, 0)], al, 32, (0, .002, .1184))
def cup(art, liquid, H=96, r0=27, r1=39):
    lathe([(0, 3), (r0 - 1, 3), (r0, 0), (r0 + .4, .6)] , mat('#f4f0e6', .5)); lathe([(r0, 0), (r1, H)], mat('#ffffff', .38, img=art.save('cup'), coat=.3), turn=-.19); lathe([(r1 - .5, H), (r0 - .3, 4)], mat('#f2eee4', .5)); tube([(.001 * r1 * math.cos(t), .001 * r1 * math.sin(t), H / 1000) for t in [i * math.pi / 12 for i in range(24)]], .0011, mat('#f4f0e6', .45), closed=True)
    k = .86; lathe([(0, H * k), (r0 + (r1 - r0) * k - .5, H * k)], liquid)
def orange_drink():
    C = 2 * math.pi * 33; a = Art(C, 97, '#e8782a')
    for k in (0, .5):
        x = C * (.25 + k); a.oval(x, 58, 21, 21, '#f6e9cf').oval(x, 58, 18, 18, '#ef9330'); [a.line([(x, 58), (x + 17 * math.cos(t), 58 + 17 * math.sin(t))], '#f6e9cf', 1) for t in [i * math.pi / 4 for i in range(8)]]; a.text(x, 21, 'NUDNICK\'S', 'black', 16, '#4a2413', 70).text(x, 88, 'ORANGE DRINK', 'cond', 8, '#4a2413')
    cup(a, mat('#ef8a1c', .12, sss=.4)); 
def chewing_gum():
    a = Art(74, 19, '#f3efe2'); a.rect(0, 0, 74, 4.5, '#2f7d4b').rect(0, 14.5, 74, 4.5, '#2f7d4b').text(37, 9.6, 'SPEARMINT', 'black', 8.6, '#2f7d4b', 52).text(8, 9.6, '5', 'cond', 7, '#b9302a').text(67, 9.6, '10¢', 'cond', 5, '#b9302a'); i = a.save('gum'); r = (0, 0, .3); box(.074, .019, .0115, mat('#e9e4d4', .35), rot=r, r=.0008); label(.0735, .0185, i, (0, 0, .01165), r, .3, .4)
    for k, dx in ((0, .012), (1, .021)): box(.074, .0185, .0018, mat((.75, .75, .74), .3, 1), (dx * math.cos(.3) + .004 * k, dx * math.sin(.3), .0012 + .004 * k), r, r=.0002)
    box(.073, .0188, .0018, mat((.8, .8, .79), .28, 1), (.012, -.034, .0002), (0, 0, -.12), r=.0003); box(.05, .0192, .0021, mat('#f3efe2', .5), (.022, -.0352, .0001), (0, 0, -.12), r=.0003)
def mints():
    C = 2 * math.pi * 9.6; a = Art(C, 70, '#2c5f94')
    for y in (0, 60): a.rect(0, y, C, 10, '#cfd3d4')
    for k in (0, .5): a.text(C * (.25 + k), 35, 'PEPPER MINTS', 'black', 9, '#f4f0e6', 48, turn=90)
    a.line([(0, 12), (C, 12)], '#f4f0e6', .8).line([(0, 58), (C, 58)], '#f4f0e6', .8); foil = mat((.8, .8, .79), .32, 1, bump=.5, bscale=500); r = (0, math.pi / 2, .28)
    lathe([(9.6, 0), (9.6, 70)], mat('#ffffff', .4, img=a.save('mint')), at=(-.033, -.01, .0097), rot=r, turn=.2); [lathe(p, foil, 40, (-.033, -.01, .0097), r) for p in ([(3, -3), (7, -2.4), (9.4, 0), (9.6, 2)], [(9.6, 68), (9.4, 70), (6, 71.6), (0, 71.4)])]
    w = mat('#f2f1ea', .45, sss=.2); [lathe([(3, 1), (3, 3), (4, 3.8), (8, 3.8), (9, 2.9), (9, .9), (8, 0), (4, 0), (3, 1)], w, 48, p, q) for p, q in (((.052, -.012, 0), (0, 0, 0)), ((.045, -.034, 0), (0, 0, 0)), ((.0605, -.016, .0035), (0, .32, .5)))]
def cigar():
    m = mat('#5a3219', .72, bump=.8, bscale=90); P = [(0, 0), (4.5, .3), (7.6, 1), (8.4, 6), (8.8, 40), (8.9, 90), (8.4, 122), (6.6, 136), (3.4, 143), (0, 145)]; r = (0, math.pi / 2, .3); lathe(P, m, 64, (-.07, -.022, .0089), r)
    a = Art(56, 17, '#8c1d1d'); a.rect(0, 0, 56, 2, '#d9ad4c').rect(0, 15, 56, 2, '#d9ad4c')
    for k in (0, .5): a.oval(56 * (.25 + k), 8.5, 9, 6.4, '#d9ad4c').oval(56 * (.25 + k), 8.5, 7.6, 5.2, '#8c1d1d').text(56 * (.25 + k), 8.7, 'U', 'serif', 7.5, '#f0dfae')
    q = .105; lathe([(9.1, 0), (9.1, 15)], mat('#ffffff', .3, .3, img=a.save('band')), 64, (-.07 + q * math.cos(.3), -.022 + q * math.sin(.3), .0091), r, turn=.3)
    b = Art(38, 50, '#1e3d2f'); b.rect(2, 2, 34, 46, '#d9ad4c').rect(2.8, 2.8, 32.4, 44.4, '#1e3d2f').text(19, 17, 'UNANIMOUS', 'serif', 6.4, '#e8d29a', 31).text(19, 25, 'CIGAR STORES', 'serif', 3.6, '#e8d29a').text(19, 38, 'CLOSE COVER', 'cond', 3, '#e8d29a').text(19, 42, 'BEFORE STRIKING', 'cond', 3, '#e8d29a'); box(.038, .05, .0042, mat('#1e3d2f', .5), (.03, .035, 0), (0, 0, -.25), r=.0006); label(.0372, .049, b.save('book'), (.03, .035, .0044), (0, 0, -.25), .4)
def pipe_tobacco():
    a = Art(80, 112, '#33241a'); a.rect(3, 3, 74, 106, '#c79a4a', 3).rect(4, 4, 72, 104, '#5c1f18', 2.4).oval(40, 52, 25, 20, '#e8d7ae').oval(40, 52, 23.5, 18.5, '#33241a').line([(26, 46), (30, 56), (38, 58)], '#c79a4a', 5).line([(38, 57), (56, 46)], '#c79a4a', 2.4).text(40, 20, 'OLD HARBOR', 'serif', 10, '#e8d7ae', 66).text(40, 83, 'PIPE TOBACCO', 'sans', 7, '#e8d7ae', 64).text(40, 93, 'BURLEY · CUT PLUG', 'cond', 5, '#c79a4a').text(40, 101, '1 1/2 OZ.', 'cond', 4.6, '#c79a4a'); box(.08, .112, .021, mat('#4a1a14', .35, .3), rot=(0, 0, .2), r=.004, seg=6); label(.0745, .1065, a.save('tob'), (0, 0, .02112), (0, 0, .2), .32, .5); box(.0803, .1123, .0012, mat('#c79a4a', .35, .6), (0, 0, .0145), (0, 0, .2), r=.004)
def nut(m, at, a, s=1): lathe([(0, 0), (4.4, 1), (6.6, 5), (6.8, 9), (5.2, 14), (5.4, 18), (6.9, 23), (6.6, 28), (3.6, 32), (0, 33)], m, 28, at, (0, math.pi / 2, a)).scale = (s, s, s)
def peanuts():
    from mathutils import noise
    k = mat('#b28f62', .9, bump=.35, bscale=60); W, D, H = .07, .044, .115
    def side(u, v):
        t = u * 4; i = int(min(t, 3.999)); f = t - i; c = [(-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2)]; p, q = c[i], c[(i + 1) % 4]; x, y = p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f; s = 1 + .1 * v + .16 * max(0, v - .7); n = noise.noise(Vector((x * 60, y * 60, v * 7))) * .005 * (.3 + v); l = math.hypot(x, y); return (x * s + x / l * n, y * s + y / l * n, v * (H + .004 * math.sin(u * 40)))
    grid(side, k, 120, 60, thick=.0004); a = Art(48, 40, '#b28f62'); a.text(24, 14, 'HOT ROASTED', 'cond', 8, '#7a2019', 46).text(24, 27, 'PEANUTS', 'black', 11, '#7a2019', 46); label(.048, .04, a.save('nut'), (0, -.0262, .05), (math.pi / 2 + .06, 0, 0), .9)
    s = mat('#c99a5e', .85, bump=1, bscale=260); R = random.Random(3); [nut(s, (R.uniform(-.026, .012), R.uniform(-.014, .014), H * .86 + R.uniform(-.004, .012)), R.uniform(0, 6)) for _ in range(12)]; [nut(s, p, t) for *p, t in ((.045, -.03, .0066, .4), (.06, -.012, .0066, 2.1), (.03, -.05, .0066, -.5), (-.05, -.042, .0066, 1))]
def chips(): 
    a = Art(170, 130, '#e0b23a'); a.rect(12, 0, 146, 130, '#e6bb43').oval(85, 62, 62, 40, '#2f6b3a').oval(85, 62, 59, 37, '#e8ddb8').text(85, 52, 'Isla', 'serif', 25, '#2f6b3a').text(85, 74, 'PLANTAIN CHIPS', 'cond', 12, '#a03222', 96).text(85, 113, 'NET WT. 7/8 OZ.', 'cond', 6, '#2f6b3a'); wrapper(.17, .13, .036, a, .24, .1, .06, .15, 1.6)
def popcorn():
    H, b, t = .135, .036, .05; a = Art(100, 135, '#f3ecdc'); [a.rect(i * 20, 0, 10, 135, '#b8261f') for i in range(5)]; a.oval(50, 74, 39, 21, '#f3ecdc').text(50, 74, 'POP CORN', 'black', 16, '#b8261f', 68); m = mat('#ffffff', .5, img=a.save('pop')); inn = mat('#efe7d6', .7)
    for i in range(4):
        r = (0, 0, i * math.pi / 2); grid(lambda u, v: ((u - .5) * 2 * (b + (t - b) * v), -(b + (t - b) * v), v * H * (1 - .0) + (.006 * math.sin(u * math.pi) if v == 1 else 0)), m, 12, 12, rot=r); grid(lambda u, v: ((.5 - u) * 2 * (b + (t - b) * v - .0005), -(b + (t - b) * v - .0005), v * H), inn, 2, 2, rot=r)
    R = random.Random(5); c = [mat('#f3ead0', .75, sss=.25), mat('#f0dfae', .7, sss=.25)]
    def pop(p, s): [blob(.0062 * s, c[R.randrange(2)], tuple(Vector(p) + Vector([R.uniform(-1, 1) * .0058 * s for _ in 'xyz'])), rough=.45, seed=R.random() * 90, sub=3) for _ in range(4)]
    for i in range(95): x, y = R.uniform(-.043, .043), R.uniform(-.043, .043); pop((x, y, H - .008 + .028 * (1 - (x * x + y * y) / .0037) + R.uniform(-.004, .003)), R.uniform(.85, 1.2))
    for p in ((.075, -.05, .007), (.09, -.025, .007), (-.07, -.066, .007)): pop(p, 1)
def batteries():
    C = 2 * math.pi * 16.8; a = Art(C, 56, '#1d1c1b'); a.rect(0, 0, C, 15, '#c9772b').rect(0, 15, C, 1.5, '#e8dfc8')
    for k in (0, .5): a.text(C * (.25 + k), 31, 'VOLTMAN', 'black', 12, '#e8dfc8', 36).text(C * (.25 + k), 42, 'HEAVY DUTY · 1.5 VOLTS', 'cond', 5, '#e8dfc8').text(C * (.25 + k), 49, 'SIZE D', 'cond', 6, '#c9772b')
    m = mat('#ffffff', .35, .1, img=a.save('bat'), coat=.4); s = STEEL(.3)
    for at, r, t in (((-.022, .012, 0), (0, 0, 0), -.2), ((.024, -.016, 0), (0, 0, 0), -.17), ((.032, .038, 0), (0, 0, 0), -.1)): lathe([(16.8, 0), (16.8, 56)], m, at=(at[0], at[1], .0022), rot=r, turn=t); lathe([(0, 0), (15.6, 0), (16.6, 1), (16.8, 2.2)], s, at=at); lathe([(16.8, 58.2), (16.4, 59.6), (15, 59.4), (8, 59.2), (5.2, 59.4), (4.8, 62), (0, 62.2)], s, at=at)
def flashlight():
    c = STEEL(.2); r = (0, math.pi / 2, .32); at = (-.09, -.03, .027); P = [(0, 0), (15, 0), (17, 2), (17.4, 8), (16.8, 10)]
    lathe(P, c, at=at, rot=r); lathe([(16.8, 10)] + [(16.8 + (.55 if i % 2 else 0), 10 + i * 1.1) for i in range(90)] + [(16.8, 112), (17.6, 114), (18, 120), (26, 146), (27, 149), (27, 162), (25.6, 164), (24.6, 162)], c, at=at, rot=r); lathe([(24.6, 160), (0, 160.4)], glass(), at=at, rot=r); lathe([(24, 158), (14, 146), (3, 140), (0, 140)], mat((.85, .85, .84), .08, 1), at=at, rot=r); blob(.003, mat('#fff3d0', .2), tuple(Vector(at) + Matrix.Rotation(.32, 3, 'Z') @ Vector((.146, 0, 0))))
    d = Matrix.Rotation(.32, 3, 'Z'); box(.026, .011, .004, mat('#a5241f', .35, coat=.5), tuple(Vector(at) + d @ Vector((.072, -.0, .0168))), (0, 0, .32), r=.0016)
def fan():
    g = mat('#6f8f86', .35, .2, coat=.6); c = STEEL(.18); z = .17; lathe([(0, 26), (18, 26), (24, 20), (62, 9), (66, 5), (66, 0), (0, 0)], g); lathe([(9, 20), (8, 70), (12, 78), (0, 80)], g); lathe([(0, 0), (30, 2), (38, 14), (38, 60), (30, 76), (0, 82)], g, at=(0, .016, z), rot=(-math.pi / 2, 0, 0)); box(.02, .03, .05, g, (0, .02, .068), r=.004)
    f = lambda R, y, r: tube([(R * math.cos(t), y, z + R * math.sin(t)) for t in [i * math.pi / 16 for i in range(32)]], r, c, closed=True); [f(R, y, .0014) for R, y in ((.135, -.02), (.1, -.047), (.066, -.056), (.032, -.06))]; f(.136, .012, .0022); f(.1, .026, .0014)
    for i in range(36): t = i * math.pi / 18; p = lambda R, y: (R * math.cos(t), y, z + R * math.sin(t)); tube([p(.012, -.061), p(.05, -.06), p(.1, -.047), p(.13, -.028), p(.136, .01), p(.1, .027), p(.04, .03)], .0008, c, res=2)
    lathe([(0, 4), (12, 3), (15, 0)], g, 48, (0, -.0605, z), FRONT); a = mat('#7d9a92', .3, .4)
    for i in range(4):
        def b(u, v, k=i * math.pi / 2 + .4): R = .018 + u * .104; w = .05 * math.sin(min(1, u * 1.5 + .18) * math.pi * .55) * (1 - .25 * u ** 4); q = (v - .5) * w; return (R * math.cos(k) - q * math.sin(k), -.022 + (v - .5) * .034 * (1 - u * .4), z + R * math.sin(k) + q * math.cos(k))
        grid(b, a, 20, 12, thick=.0012)
def candles():
    w = mat('#f0ead9', .42, sss=.5); a = Art(150, 46, '#26406b'); a.rect(3, 3, 144, 40, '#e9e1cb').rect(4, 4, 142, 38, '#26406b').text(75, 19, 'HOUSEHOLD CANDLES', 'cond', 13, '#e9e1cb', 130).text(75, 33, 'SIX · WHITE · 5 INCH', 'cond', 7, '#e6bb43'); box(.15, .046, .04, mat('#26406b', .6), (0, .02, 0), (0, 0, .12), r=.0008); label(.149, .045, a.save('can'), (0, .02, .04015), (0, 0, .12), .55); s = Art(150, 40, '#26406b'); s.text(75, 20, 'HOUSEHOLD CANDLES', 'cond', 12, '#e9e1cb', 130); label(.149, .039, s.save('cn'), (.023 * math.sin(.12) + .00002, .02 - .023 * math.cos(.12) - .0002, .02), (math.pi / 2, 0, .12), .55)
    for y, t in ((-.03, .05), (-.054, -.09)): r = (0, math.pi / 2, t); lathe([(0, 0), (9.8, 0), (9.8, 118), (8, 123), (3, 127), (0, 127.4)], w, 48, (-.064, y, .0098), r); tube([(0, 0, 0), (.004, .001, 0), (.008, 0, .001), (.011, -.002, .002)], .0008, mat('#ddd6c6', .9), (-.064 + .127 * math.cos(t), y + .127 * math.sin(t), .0098), (0, 0, t))
def bolt_cutters():
    red, k, s = mat('#a52a1f', .4, coat=.5), mat('#1c1b1a', .55), mat((.35, .35, .35), .4, 1); r = .3
    for q in (1, -1): tube([(-.3, q * .058, .012), (-.2, q * .055, .012), (-.08, q * .038, .012), (0, q * .016, .012)], .0095, red, rot=(0, 0, r)); tube([(-.33, q * .0585, .012), (-.27, q * .0572, .012), (-.21, q * .0556, .012)], .0122, k, rot=(0, 0, r)); me = bpy.data.meshes.new('j'); P = [(-.004, .004), (.03, .003), (.062, .0005), (.084, .001), (.088, .008), (.07, .026), (.04, .03), (.004, .024), (-.02, .022)]; n = len(P); V = [(x, q * y, z) for z in (.005, .019) for x, y in P]; me.from_pydata(V, [], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); o = link(me, s, rot=(0, 0, r), smooth=False); B = bmesh.new(); B.from_mesh(me); bmesh.ops.recalc_face_normals(B, faces=B.faces); B.to_mesh(me); B.free(); bevel(o, .0014)
    for x, y in ((.02, 0), (-.004, .016), (-.004, -.016)): p = Matrix.Rotation(r, 3, 'Z') @ Vector((x, y, .019)); lathe([(6.5, 0), (6.5, 3), (5, 4.4), (0, 4.6)], STEEL(.3), 6 if x > 0 else 32, tuple(p))
def crowbar(): tube([(-.31, 0, .0085), (-.2, 0, .0085), (0, 0, .0085), (.2, 0, .0085), (.262, .002, .0085), (.292, .018, .0085), (.29, .045, .0085), (.262, .055, .0085)], .0085, mat('#2c4a63', .45, .4, bump=.3, bscale=120), rot=(0, 0, .3), res=2, taper=[.75, 1, 1, 1, 1, 1, .95, .7])
def tire_iron(): m = mat((.33, .32, .31), .45, 1, bump=.5, bscale=140); tube([(-.24, 0, .0085), (-.1, 0, .0085), (.1, 0, .0085), (.19, 0, .0085), (.222, .012, .0085), (.236, .05, .0085)], .0085, m, rot=(0, 0, .3)); d = Matrix.Rotation(.3, 3, 'Z'); lathe([(9, 20), (9, 14), (13, 12), (13, 0), (9.5, 0), (9.5, 8), (0, 8)], m, 48, tuple(d @ Vector((.236, .052, .013))), (-math.pi / 2, 0, .3 - .15)); box(.05, .02, .004, m, tuple(d @ Vector((-.255, 0, .006))), (0, 0, .3), r=.0018)
def sunglasses():
    k = mat('#2a1710', .16, coat=.8); L = mat('#1a2016', .02, trans=.55, ior=1.4); e = lambda t: (math.copysign(abs(math.cos(t)) ** .82, math.cos(t)) * .027, math.copysign(abs(math.sin(t)) ** .82, math.sin(t)) * .0225)
    for q in (1, -1): X = q * .034; tube([(X + e(t)[0], -.03 + abs(X + e(t)[0]) * .10, .024 + e(t)[1]) for t in [i * math.pi / 12 for i in range(24)]], .0028, k, closed=True); grid(lambda u, v: (X + e(u * 2 * math.pi)[0] * v, -.0305 + abs(X + e(u * 2 * math.pi)[0] * v) * .10, .024 + e(u * 2 * math.pi)[1] * v), L, 48, 8, thick=.0012); tube([(q * .062, -.024, .034), (q * .066, -.018, .034), (q * .067, .02, .032), (q * .066, .07, .026), (q * .064, .098, .012), (q * .062, .112, .003)], .0026, k); box(.006, .004, .006, STEEL(.25), (q * .0625, -.0275, .031), r=.0006)
    tube([(-.0085, -.0295, .031), (-.003, -.031, .0345), (.003, -.031, .0345), (.0085, -.0295, .031)], .0029, k)
def aspirin():
    a = Art(48, 34, '#e8e1cd'); a.rect(1.5, 1.5, 45, 31, '#a3261f', 2).rect(2.3, 2.3, 43.4, 29.4, '#e8e1cd', 1.6).text(24, 12, 'ASPIRIN', 'black', 11, '#a3261f', 40).text(24, 21, '12 TABLETS · 5 GRAINS', 'cond', 4.4, '#33302b', 40).text(24, 27, 'KEEP OUT OF REACH OF CHILDREN', 'cond', 2.6, '#33302b', 40); box(.048, .034, .0085, mat('#d9d2bd', .3, .5), rot=(0, 0, .25), r=.0028, seg=5); label(.0445, .0305, a.save('asp'), (0, 0, .0086), (0, 0, .25), .28, .5); w = mat('#f3f1ea', .7); [lathe([(0, 0), (4.6, 0), (5.2, .8), (5.2, 2.6), (4.6, 3.4), (0, 3.6)], w, 40, p, q) for p, q in (((.034, -.012, 0), (0, 0, 0)), ((.027, -.024, 0), (0, 0, 0)), ((.0395, -.0205, .0012), (.35, .2, 0)))]
def first_aid():
    a = Art(200, 130, '#e9e5d8'); a.oval(100, 55, 32, 32, '#2f7046').rect(93, 34, 14, 42, '#f1eee3').rect(79, 48, 42, 14, '#f1eee3').text(100, 107, 'FIRST AID', 'black', 22, '#2f7046', 170); m = mat('#e6e2d5', .32, .1, coat=.5); box(.2, .13, .05, m, rot=(0, 0, .2), r=.006, seg=6); box(.203, .133, .0016, mat('#cdc8ba', .4, .2), (0, 0, .03), (0, 0, .2), r=.005); label(.188, .12, a.save('aid'), (0, 0, .0502), (0, 0, .2), .3, .4); d = Matrix.Rotation(.2, 3, 'Z')
    for x in (-.055, .055): box(.018, .004, .022, STEEL(.25), tuple(d @ Vector((x, -.0665, .02))), (0, 0, .2), r=.0012)
    tube([tuple(d @ Vector(p)) for p in ((-.03, -.066, .024), (-.03, -.074, .02), (-.02, -.084, .012), (.02, -.084, .012), (.03, -.074, .02), (.03, -.066, .024))], .0022, STEEL(.25))
def film_pack():
    a = Art(90, 108, '#efe8d6'); [a.rect(0, 62 + i * 9, 90, 9, c) for i, c in enumerate(('#d9912c', '#c4642a', '#8e3a2c', '#4d2f3a'))]; a.text(45, 20, 'Snapwell', 'serif', 18, '#33251f', 80).text(45, 36, 'INSTANT COLOR FILM', 'cond', 8.6, '#33251f', 80).text(45, 51, '8 PICTURES', 'sans', 6, '#c4642a').rect(0, 98, 90, 10, '#33251f').text(45, 103, 'DEVELOP BEFORE JAN 1976', 'cond', 4.6, '#efe8d6'); box(.09, .108, .03, mat('#e6dfcc', .5), rot=(0, 0, .22), r=.0008); label(.0892, .1072, a.save('film'), (0, 0, .03015), (0, 0, .22), .4, .3); s = Art(90, 30, '#c4642a'); s.text(45, 15, 'Snapwell', 'serif', 14, '#efe8d6'); label(.0892, .029, s.save('fs'), (.0541 * math.sin(.22), -.0541 * math.cos(.22) - .0001, .015), (math.pi / 2, 0, .22), .45, .3)
    p = Art(88, 107, '#f1ede2'); p.rect(4.5, 7, 79, 79, '#9db7bd').rect(4.5, 56, 79, 30, '#7d7466').rect(18, 24, 16, 46, '#6b5a4c').rect(38, 14, 18, 56, '#84705c').rect(60, 32, 16, 38, '#5d5147').rect(26, 66, 40, 9, '#d9a92c', 2); label(.088, .107, p.save('pic'), (.074, -.045, .0014), (0, 0, -.3), .2, .8); box(.088, .107, .0009, mat('#ece7da', .5), (.074, -.045, .0002), (0, 0, -.3), r=.0002)
def ice():
    m = mat('#eef6fa', .16, trans=.9, ior=1.31); o = box(.15, .1, .1, m, rot=(0, 0, .3), r=.007, seg=4); s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 4; t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .05; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .006; R = random.Random(2); w = mat('#ffffff', .3, trans=.7, ior=1.02)
    [blob(R.uniform(.0008, .0022), w, (R.uniform(-.035, .035), R.uniform(-.02, .02), R.uniform(.02, .085)), (1, 1, 2.6), sub=2) for _ in range(70)]; lathe([(0, 1.1), (50, 1), (72, .6), (80, 0)], mat('#e8f2f4', .02, trans=1, ior=1.33), at=(.01, -.012, -.0003))
def beer():
    lathe([(0, 0), (30, 0), (31, 1), (30, 8), (27, 12), (27.5, 30), (33, 90), (35, 150), (34, 151), (33.6, 150), (31.6, 90), (26, 30), (25, 17), (0, 14)], glass()); lathe([(0, 14.4), (24.8, 17.4), (25.8, 30), (31.4, 90), (33, 128), (0, 128)], mat('#e39a1e', .02, trans=.92, ior=1.34)); f = mat('#f5ecd6', .8, sss=.4, bump=.6, bscale=420); lathe([(33.1, 127), (33.4, 148), (31.5, 155), (24, 158.5), (0, 160)], f); a = Art(94, 94, '#f0ead8'); a.oval(47, 47, 47, 47, '#f0ead8').oval(47, 47, 43, 43, '#b8862c').oval(47, 47, 41.5, 41.5, '#f0ead8').text(47, 30, 'Rhinegilt', 'italic', 17, '#a87a22', 74).text(47, 80, 'EXTRA DRY', 'cond', 8, '#33302b')
    im = a.save('mat'); grid(lambda u, v: ((.047 * v) * math.cos(u * 2 * math.pi), .047 * v * math.sin(u * 2 * math.pi), 0), mat('#efe8d6', .9), 64, 2, (.06, -.062, .0012)); me = label(.094, .094, im, (.06, -.062, .0014), (0, 0, .2), .9); lathe([(47, 0), (47, 1.2)], mat('#d9d0ba', .95), at=(.06, -.062, 0))
    for v in list(bpy.data.objects):
        if v is me: me2 = v.data; bpy.data.objects.remove(v)
    def disc(u, v): return ((.0468 * v) * math.cos(u * 2 * math.pi), .0468 * v * math.sin(u * 2 * math.pi), 0)
    o = grid(disc, mat('#ffffff', .9, img=im), 96, 2, (.06, -.062, .00135), (0, 0, .15)); q = o.data.uv_layers[0].data
    for p in o.data.polygons:
        for l in p.loop_indices: c = o.data.vertices[o.data.loops[l].vertex_index].co; q[l].uv = (.5 + c.x / .094, .5 + c.y / .094)
AMBER = lambda: mat('#c9691a', .02, trans=.86, ior=1.33)
def whiskey(): lathe([(0, 0), (19, 0), (20, 1), (25, 58), (24.4, 59), (23.4, 58), (19.6, 14), (0, 12)], glass()); lathe([(0, 11.6), (20.2, 13.6), (22.9, 44), (0, 44)], AMBER()); C = Art(120, 120, '#f1ece0'); box(.12, .12, .0016, mat('#efe9dc', .95, bump=.4, bscale=300), (.004, -.004, -.0017), (0, 0, .5), r=.0003)
def highball():
    lathe([(0, 0), (30, 0), (31, 1.4), (33, 138), (32.4, 139), (31.6, 138), (29.6, 14), (0, 11)], glass()); lathe([(0, 10.6), (30.1, 13.6), (31.9, 118), (0, 118)], mat('#e0a04a', .02, trans=.86, ior=1.33)); R = random.Random(9); i = mat('#fff4e2', .1, trans=.6, ior=1.3)
    for z, x, y in ((.1, -.008, -.006), (.106, .01, .006), (.078, .004, -.008), (.055, -.006, .004)): box(.024, .024, .022, i, (x, y, z), (R.uniform(-.4, .4), R.uniform(-.4, .4), R.uniform(0, 3)), r=.003)
    tube([(.02, .004, .02), (.012, .0, .09), (.004, -.004, .165)], .0021, mat('#b8261f', .4))
def bottle(prof, liquid_top, tint, liquid, art, z0, h, r, capc, capz, caph, capr):
    lathe(prof, glass(tint)); inner = [(max(0, a - 2.2), max(3, b)) for a, b in prof if b <= liquid_top] ; inner = [(0, 4)] + [p for p in inner if p[0] > 0] + [(max(2, np.interp(liquid_top, [b for _, b in prof], [a for a, _ in prof]) - 2.2), liquid_top), (0, liquid_top)]; lathe(inner, liquid)
    lathe([(r + .25, z0), (r + .25, z0 + h)], mat('#ffffff', .45, img=art.save('bl')), turn=-.19); lathe([(capr, capz), (capr, capz + caph - 1), (capr - 1, capz + caph), (0, capz + caph)], capc)
def liquor(name, l2, l3, H=1.):
    C = 2 * math.pi * 43; a = Art(C, 100, '#17130f')
    for k in (0, .5): x = C * (.25 + k); a.rect(x - 58, 0, 116, 100, '#17130f').rect(x - 52, 5, 104, 90, '#c79a4a').rect(x - 51, 6, 102, 88, '#17130f').oval(x, 30, 15, 17, '#e9dcb8').oval(x, 26, 5, 6.4, '#8f6a4a').poly([(x - 11, 45), (x - 7, 33), (x + 7, 33), (x + 11, 45)], '#2f2a26').rect(x - 6, 16, 12, 3, '#2f2a26').text(x, 60, name, 'serif', 19, '#e9dcb8', 94).text(x, 75, l2, 'cond', 8, '#c79a4a', 92).text(x, 86, l3, 'cond', 6, '#e9dcb8', 92)
    return a
def rye(): bottle([(0, 3), (36, 0), (42, 2), (43, 8), (43, 170), (40, 188), (26, 212), (16, 226), (15, 268), (16.4, 270), (16.4, 276), (0, 276)], 205, '#ffffff', AMBER(), liquor('Old Crony', 'STRAIGHT RYE WHISKEY', '86 PROOF · FULL QUART'), 34, 100, 43, mat('#17130f', .35, coat=.5), 262, 26, 17.6)
def pint():
    a = liquor('Old Crony', 'STRAIGHT RYE WHISKEY', '86 PROOF · ONE PINT'); im = a.im.crop((round((2 * math.pi * 43 * .25 - 52) * 12), 60, round((2 * math.pi * 43 * .25 + 52) * 12), 1140)); p = f'{TMP}/pint.png'; im.save(p); g = box(.09, .036, .145, glass(), r=.014, seg=8); box(.084, .03, .118, AMBER(), (0, 0, .004), r=.012, seg=8); label(.066, .066, p, (0, -.01815, .068), FRONT, .45); lathe([(30, 0), (24, 10), (15, 18), (13, 24), (13, 34)], glass(), at=(0, 0, .1385)).scale = (1, .62, 1); lathe([(14.5, 0), (14.5, 19), (13.5, 20), (0, 20)], mat('#17130f', .35, coat=.5), at=(0, 0, .160))
def wine():
    C = 2 * math.pi * 37.5; a = Art(C, 78, '#efe6cf')
    for k in (0, .5): x = C * (.25 + k); a.rect(x - 46, 4, 92, 70, '#6e1a24').rect(x - 45, 5, 90, 68, '#efe6cf').text(x, 22, 'Valle Rosso', 'italic', 15, '#6e1a24', 82).text(x, 40, 'RED TABLE WINE', 'serif', 7.4, '#2a211c', 80).line([(x - 30, 49), (x + 30, 49)], '#6e1a24', .6).text(x, 58, 'California · 12% by volume', 'book', 5, '#2a211c').text(x, 67, '4/5 QUART', 'cond', 5, '#2a211c')
    bottle([(0, 14), (28, 2), (35, 0), (37.5, 3), (37.5, 186), (34, 206), (18, 232), (14, 246), (13.6, 292), (15, 293), (15, 299), (0, 299)], 236, '#3d6a34', mat('#2c0610', .0, trans=.9, ior=1.34), a, 52, 78, 37.5, mat('#5c141d', .4, .3), 246, 54, 15.4)
def subway_token():
    m = mat((.72, .50, .22), .36, 1, bump=.05, bscale=900)
    def tok(at, rot=(0, 0, 0)):
        o = lathe([(0, 1.3), (9.2, 1.3), (9.6, 1.9), (11.1, 1.9), (11.5, 1.5), (11.5, .4), (11.1, 0), (0, 0)], m, 96, at, rot); M = Matrix.Translation(at) @ __import__('mathutils').Euler(rot).to_matrix().to_4x4()
        for t, x, y, s in (('N', -.0042, .0002, .0062), ('Y', 0, .0002, .0088), ('C', .0045, .0002, .0062)): c = bpy.data.curves.new('n', 'FONT'); c.body = t; c.size = s; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .00028; c.bevel_depth = .00006; c.font = bpy.data.fonts.load(font_path); c.materials.append(m); q = bpy.data.objects.new('n', c); bpy.context.scene.collection.objects.link(q); q.matrix_world = M @ Matrix.Translation((x, y, .0014))
        for i, ch in enumerate('GOOD FOR ONE FARE'): pass
    face('sans', 10); font_path = f'{TMP}/sans.ttf'; tok((-.012, 0, 0), (0, 0, .2)); tok((.0135, .004, 0), (0, 0, -.5)); tok((.003, -.0165, .00095), (.09, 0, .1))
def bloom(m, at, R, layers, cup, tilt=(0, 0, 0), petals=5, ruffle=0.):
    from mathutils import noise, Euler
    E = Euler(tilt).to_matrix()
    for L in range(layers):
        f = (L + 1) / layers; r = R * (.28 + .72 * f); up = cup * (1 - f * .62)
        for i in range(petals + L):
            a = i / (petals + L) * 2 * math.pi + L * 1.1
            def p(u, v, a=a, r=r, up=up, L=L): w = (u - .5) * (2.6 / (petals + L) * 2 * math.pi * .62) * (math.sin((v * .82 + .1) * math.pi) ** .5); q = r * (.12 + v * .9); z = R * (.1 + up * 1.35 * v ** .8 - (.32 * f * v ** 3)) + ruffle * R * noise.noise(Vector((u * 7 + i, v * 5, L))) * v; return tuple(Vector(at) + E @ Vector((q * math.cos(a + w), q * math.sin(a + w), z)))
            grid(p, m, 10, 8, thick=.0004)
def bouquet(kind, n):
    from mathutils import noise
    G = mat('#3f6b34', .6); P = mat('#e9e4d6', .8, bump=.3, bscale=40); r = .34; D = Matrix.Rotation(r, 3, 'Z'); Rn = random.Random(7); L = .30
    if n > 1:
        def cone(u, v): t = (u - .5) * 2 * math.pi * .86 + math.pi * 1.5; q = .016 + v * .058 * (1 + .1 * noise.noise(Vector((u * 5, v * 3, 1)))); return tuple(D @ Vector((-.16 + v * .2 + .03 * math.cos(u * 2 * math.pi) * v, q * math.cos(t) * 1.1, max(.001, .03 + v * .018 + q * math.sin(t) * .8))))
        grid(cone, P, 60, 24, thick=.0004); tube([tuple(D @ Vector((-.115 + .002 * math.sin(t * 3), .031 * math.cos(t), .034 + .024 * math.sin(t)))) for t in [i * math.pi / 8 for i in range(16)]], .0016, mat('#7c1f1f' if kind == 'rose' else '#d9b23a', .4), closed=True)
    H = [(0, 0)] if n == 1 else [(math.cos(i * 2.4) * .0165 * math.sqrt(i) * 1.25, math.sin(i * 2.4) * .0105 * math.sqrt(i) * 1.25) for i in range(n)]
    for i, (y, z) in enumerate(H):
        x = .098 + Rn.uniform(-.012, .016) if n > 1 else .1; zz = (.058 + z * 1.15) if n > 1 else .017; h = D @ Vector((x, y, zz)); tube([tuple(D @ Vector((-.2 if n > 1 else -.17, y * .25, .03 if n > 1 else .003))), tuple(D @ Vector((-.05, y * .5, .036 if n > 1 else .004))), tuple(D @ Vector((.05, y * .9, zz - .004))), tuple(h)], .0019, G)
        tl = (0, math.pi / 2 - (.95 if n > 1 else .75), r + y * 5)
        if kind == 'rose': bloom(mat('#8e1220', .55, sss=.2), tuple(h), .021, 4, 1.05, tl, 3)
        elif kind == 'carnation': bloom(mat('#d9566e', .7, sss=.2), tuple(h), .026, 6, .95, tl, 6, .35)
        else:
            from mathutils import Euler
            E = Euler(tl).to_matrix(); w = mat('#f4f1e8', .6, sss=.25)
            for k in range(16): a = k * math.pi / 8 + i; grid(lambda u, v, a=a: tuple(h + E @ Vector((((.006 + v * .017) * math.cos(a) - (u - .5) * .0062 * math.sin(math.pi * (.15 + v * .8)) * math.sin(a)), ((.006 + v * .017) * math.sin(a) + (u - .5) * .0062 * math.sin(math.pi * (.15 + v * .8)) * math.cos(a)), .001 - .003 * v * v))), w, 4, 6, thick=.0003)
            blob(.0068, mat('#e0a91f', .8, bump=1, bscale=900), tuple(h + E @ Vector((0, 0, .001))), (1, 1, .55), tl, sub=3)
    if n == 1 or kind == 'rose':
        for x, y, a in ((-.02, .012, .7), (-.075, -.012, -.7)) if n == 1 else ((.072, .046, .5), (.075, -.05, -.6), (.09, .02, .2)): q = D @ Vector((x, y * .3 if n == 1 else y, .006 if n == 1 else .05)); grid(lambda u, v: tuple(q + Matrix.Rotation(r + a, 3, 'Z') @ Vector((v * .042, (u - .5) * .024 * math.sin(math.pi * (.06 + v * .92)), .006 * math.sin(v * 3) + .004 * abs(u - .5)))), G, 8, 12, thick=.0003)
def roses(): bouquet('rose', 12)
def daisies(): bouquet('daisy', 14)
def carnation(): bouquet('carnation', 1)
def ammo():
    a = Art(92, 60, '#2e4a3a'); a.rect(3, 3, 86, 54, '#d9c48c').rect(4, 4, 84, 52, '#2e4a3a').text(46, 18, '.38 SPECIAL', 'black', 13, '#e6d6a6', 76).text(46, 32, '50 CARTRIDGES', 'cond', 8, '#d9c48c').text(46, 46, '158 GRAIN LEAD', 'cond', 6, '#e6d6a6'); r = (0, 0, .25); box(.092, .06, .04, mat('#27402f', .6), (0, .01, 0), r, r=.0008); label(.0912, .0592, a.save('am'), (0, .01, .04015), r, .5); s = Art(92, 38, '#2e4a3a'); s.text(46, 19, '.38 SPECIAL', 'black', 13, '#e6d6a6', 76); d = Matrix.Rotation(.25, 3, 'Z'); label(.0912, .038, s.save('a2'), tuple(Vector((0, .01, 0)) + d @ Vector((0, -.0302, .02))), (math.pi / 2, 0, .25), .5)
    B, l = mat((.75, .52, .23), .25, 1), mat((.24, .24, .25), .5, .8); c = lambda at, rot: (lathe([(0, .3), (5, .2), (5.6, .6), (5.6, 1.6), (4.8, 2.2), (4.82, 29)], B, 48, at, rot), lathe([(4.6, 29), (4.55, 33), (3.4, 37.4), (1.4, 39.2), (0, 39.4)], l, 48, at, rot)); c((.052, -.038, 0), (0, 0, 0)); c((.068, -.03, 0), (0, 0, 0)); c((-.005, -.052, .0056), (0, math.pi / 2, -.35))
GOODS = [newspaper, street_map, cigarettes, candy_bar, magazine, soda, orange_drink, chewing_gum, mints, cigar, pipe_tobacco, peanuts, chips, popcorn, batteries, flashlight, fan, candles, bolt_cutters, crowbar, tire_iron, sunglasses, aspirin, first_aid, film_pack, ice, beer, whiskey, highball, rye, pint, wine, subway_token, roses, daisies, carnation, ammo]
for f in GOODS:
    n = f.__name__
    if want and n not in want: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; f(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in S.objects: e = o.evaluated_get(dg); me = e.to_mesh(); q = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', q); M = np.array(o.matrix_world); pts.append(q.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]); e.to_mesh_clear()
    P = np.concatenate(pts); lo, hi = P.min(0), P.max(0)
    # from here on food's studio (tools/food/items.py)
    c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) * .45)); d = Vector((math.cos(math.radians(34)) * math.sin(.35), -math.cos(math.radians(34)) * math.cos(.35), math.sin(math.radians(34)))); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.angle = math.radians(24); cam.data.clip_start = .01; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); R = np.array(cam.rotation_euler.to_matrix()); v = (P - np.array(c)) @ R; mid = (v.min(0) + v.max(0)) / 2; c = c + Vector((R @ [mid[0], mid[1], 0]).tolist()); v = v - [mid[0], mid[1], 0]; k = math.tan(cam.data.angle / 2) * .84; dist = max((np.abs(v[:, :2]).max(1) / k + v[:, 2]).max(), .1); cam.location = c + d * dist
    g = bpy.data.meshes.new('g'); z = lo[2] - .0002; g.from_pydata([(-3, -3, z), (3, -3, z), (3, 3, z), (-3, 3, z)], [], [(0, 1, 2, 3)]); g.materials.append(mat((.52, .45, .36), .7)); S.collection.objects.link(bpy.data.objects.new('g', g))
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1., .95, .88, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42; e = float(max(hi - lo))
    def lamp(dx, dy, dz, sz, pw, col): L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); S.collection.objects.link(L); L.data.size = sz * e; L.data.energy = pw * e * e; L.data.color = col; L.location = c + Vector((dx, dy, dz)) * e; L.rotation_euler = (c - L.location).to_track_quat('-Z', 'Y').to_euler()
    lamp(-1.6, 1.5, 2.2, .8, 62, (1., .90, .76)); lamp(2.2, -.6, 1.4, 1.6, 12, (.86, .92, 1.))
    S.render.engine = 'CYCLES'; S.cycles.samples = 64; S.cycles.use_denoising = True; S.cycles.transparent_max_bounces = 16; S.cycles.transmission_bounces = 16; S.cycles.max_bounces = 16; S.render.resolution_x = S.render.resolution_y = size; S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.quality = 86; S.render.filepath = f'{out}/{n}.webp'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35; bpy.ops.render.render(write_still=True); print('item', n, flush=True)
