"""The owner's sign pictures (art/signs, art/landmarks) on one sheet: signs/story.png, 2048 x 2048. Cut to the sign itself, its color cast taken out,
marquees with their boards left empty for the game's own titles. The cells go to src/world/exteriors/storyCells.ts.
  python3 -I tools/exteriors/storysigns.py   (then atlasKtx2.ts)"""
import json, os
from PIL import Image, ImageDraw
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); S = 2048
# id: (file, crop as shares x0 y0 x1 y1, kind, board for titles as shares of the cut picture or None)
#  kind: painted = lit by the street alone; bulbs, neon, face (a lit box) = they shine after dark
A, L = 'art/signs/', 'art/landmarks/'
WIDE = {
  'ashgrove': (A + 'ashgrove_trust_fascia.jpg', (0, .16, 1, .93), 'painted', None), 'arden': (A + 'hotel_arden_fascia.jpg', (0, 0, 1, 1), 'bulbs', None),
  'iron_gate': (A + 'iron_gate_fascia.jpg', (0, 0, 1, 1), 'painted', None), 'kallis': (A + 'kallis_furs_fascia.jpg', (0, 0, 1, 1), 'painted', None),
  'krause': (A + 'krause_fascia.jpg', (0, 0, 1, 1), 'painted', None), 'lucky_quarter': (A + 'lucky_quarter_fascia.jpg', (0, 0, 1, 1), 'bulbs', None),
  'moretti': (A + 'moretti_fascia.jpg', (0, 0, 1, 1), 'painted', None), 'royal_cafeteria': (A + 'royal_cafeteria_fascia.jpg', (0, 0, 1, 1), 'painted', None),
  'seoul_star': (A + 'seoul_star_fascia.jpg', (0, 0, 1, 1), 'face', None), 'wmhc': (A + 'wmhc_fascia.jpg', (0, .15, 1, .79), 'painted', None),
  'mercys_banner': (L + 'mercys_banner.jpg', (0, 0, 1, 1), 'painted', None), 'komodo_photo': (L + 'kodiak_window.jpg', (0, 0, 1, 1), 'face', None),
  'comet': (A + 'comet_marquee.jpg', (0, 0, 1, 1), 'bulbs', (.037, .49, .963, .9)), 'cormorant': (A + 'cormorant_marquee.jpg', (0, 0, 1, 1), 'painted', (.072, .413, .928, .833)),
  'gilded_lyre': (A + 'gilded_lyre_marquee.jpg', (0, 0, 1, 1), 'bulbs', (.07, .433, .931, .833)), 'pharaoh': (A + 'pharaoh_marquee.jpg', (0, 0, 1, 1), 'bulbs', (.028, .4, .967, .88)),
  'velvet_moon': (A + 'velvet_moon_marquee.jpg', (0, 0, 1, 1), 'bulbs', (.03, .477, .97, .923)), 'garden': (L + 'psg_marquee.jpg', (0, 0, 1, 1), 'bulbs', (.03, .33, .97, .9)),
}
GLASS = {'earls_shine': A + 'earls_shine_window.png', 'feld_frocks': A + 'feld_frocks_window.png', 'luncheonette': A + 'fifth_ave_luncheonette_window.png', 'hanyang': A + 'hanyang_house_window.png'}
TALL = {'corwin': (A + 'hotel_corwin_blade.jpg', (.24, .01, .84, .985)), 'shamrock': (A + 'shamrock_rail_blade.jpg', (.13, .07, 1, .91)), 'chelsea': (L + 'hotel_chelsea_blade.jpg', (.18, .012, .805, .977))}
# the marquees' own outline (on a picture of 900 x 300): the house wall round them goes
SHAPE = {
  'comet': [(12, 78), (35, 68), (130, 66), (135, 40), (165, 27), (190, 40), (195, 70), (240, 64), (290, 28), (370, 8), (450, 3), (560, 7), (620, 28), (672, 66), (710, 66), (712, 38), (735, 27), (770, 40), (775, 66), (865, 68), (888, 80), (890, 292), (10, 292)],
  'cormorant': [(5, 102), (18, 93), (35, 93), (35, 45), (88, 45), (90, 90), (149, 82), (151, 67), (198, 65), (200, 52), (310, 52), (312, 30), (385, 30), (390, 4), (515, 4), (518, 30), (590, 30), (595, 52), (702, 52), (706, 66), (751, 67), (753, 82), (830, 90), (838, 45), (866, 45), (868, 93), (895, 100), (897, 275), (870, 296), (40, 296), (5, 275)],
  'gilded_lyre': [(12, 100), (18, 82), (45, 70), (110, 62), (178, 58), (192, 47), (214, 62), (300, 42), (360, 14), (404, 26), (412, 4), (492, 4), (498, 26), (545, 14), (605, 36), (690, 60), (712, 47), (728, 62), (820, 50), (852, 68), (886, 82), (886, 105), (893, 292), (8, 292)],
  'velvet_moon': [(0, 80), (16, 46), (60, 31), (366, 24), (384, 6), (420, 0), (505, 0), (534, 14), (546, 27), (842, 34), (882, 46), (899, 80), (899, 299), (0, 299)],
}
def neutral(im, much=0.7):
    """What is nearly white in the picture should be white: the cast of its near-grays, taken out by `much`, brightness kept."""
    a = np.asarray(im.convert('RGB')).astype(float) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); hi, lo = a.max(2), a.min(2)
    m = (hi > .25) & (lo > .45 * hi)
    if m.mean() < .01: return im.convert('RGB'), None
    c = a[m].mean(0); g = (c.mean() / c) ** much; a = a * g; a *= .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; a /= .2126 * c[0] * g[0] + .7152 * c[1] * g[1] + .0722 * c[2] * g[2]
    a = a.clip(0, 1); a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055); return Image.fromarray((a * 255 + .5).astype('uint8')), g
out, cells, PAD = Image.new('RGBA', (S, S), (0, 0, 0, 0)), {}, 4
def put(id_, im, x, y, w, h, kind, board=None):
    im = im.resize((w - 2 * PAD, h - 2 * PAD), Image.LANCZOS); cut = id_ in SHAPE or kind == 'glass'
    if not cut: out.paste(im.resize((w, h)), (x, y))
    out.paste(im, (x + PAD, y + PAD))  # (its own edge color round it, or the neighbor bleeds in from afar)
    cells[id_] = {'uv': [(x + PAD) / S, 1 - (y + h - PAD) / S, (x + w - PAD) / S, 1 - (y + PAD) / S], 'aspect': 0, 'kind': kind, **({'board': [board[0], 1 - board[3], board[2], 1 - board[1]]} if board else {})}
W, H = S // 3, 227
for i, (id_, (f, c, kind, board)) in enumerate(WIDE.items()):
    im = Image.open(os.path.join(ROOT, f)).convert('RGB'); w, h = im.size; im = im.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h))); im, g = neutral(im)
    im = im.convert('RGBA')
    if id_ in SHAPE: m = Image.new('L', (3600, 1200), 0); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in SHAPE[id_]], fill=255); im.putalpha(m.resize(im.size, Image.LANCZOS))
    put(id_, im, (i % 3) * W, (i // 3) * H, W, H, kind, board); cells[id_]['aspect'] = round(im.width / im.height, 3); print(id_, 'gains', None if g is None else g.round(2))
y = 6 * H; GW, GH = S // 4, 342
for i, (id_, f) in enumerate(GLASS.items()):
    im = Image.open(os.path.join(ROOT, f)).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()); put(id_, im, i * GW, y, GW, GH, 'glass'); cells[id_]['aspect'] = round(im.width / im.height, 3)
y += GH
BH = 256
for i, (id_, (f, c)) in enumerate(TALL.items()):  # lying on their left side: the sheet has no room for them upright
    im = Image.open(os.path.join(ROOT, f)).convert('RGB'); w, h = im.size; im = im.crop((int(c[0] * w), int(c[1] * h), int(c[2] * w), int(c[3] * h))); a = im.width / im.height; put(id_, im.rotate(90, expand=True).convert('RGBA'), i * W, y, W, BH, 'neon'); cells[id_].update(aspect=round(a, 3), turned=True)
assert y + BH <= S, y
# a clear pixel takes the color of the nearest drawn one, or the edges draw a fringe of whatever the picture had under its alpha
a = np.asarray(out).copy(); al = a[..., 3]; al[al < 6] = 0; c = a[..., :3].astype(float); m = al >= 128; soft = ~m
for _ in range(24):
    n = np.zeros(m.shape); q = np.zeros(c.shape)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): g = np.roll(m, (dy, dx), (0, 1)); n += g; q += np.roll(c, (dy, dx), (0, 1)) * g[..., None]
    f = ~m & (n > 0); c[f] = q[f] / n[f][:, None]; m |= f
c[~m] = 40; a[..., :3] = c.round(); a[..., 3] = al; Image.fromarray(a).save(os.path.join(ROOT, 'public/textures/exteriors/signs/story.png'), optimize=True)
r4 = lambda v: [round(q, 5) for q in v]
with open(os.path.join(ROOT, 'src/world/exteriors/storyCells.ts'), 'w') as f:
    f.write('/** GENERATED by tools/exteriors/storysigns.py: the cells of signs/story.png. uv: u0 v0 u1 v1; aspect: the sign\'s own width over height; board: the empty title board as shares of the sign. */\n')
    f.write("export interface StoryCell { uv: [number, number, number, number]; aspect: number; kind: 'painted' | 'bulbs' | 'neon' | 'face' | 'glass'; turned?: true; board?: [number, number, number, number] }\nexport const STORY_CELLS = {\n")
    for k, v in cells.items(): f.write(f"  {k}: {{ uv: {r4(v['uv'])}, aspect: {v['aspect']}, kind: '{v['kind']}'{', turned: true' if v.get('turned') else ''}{', board: ' + str(r4(v['board'])) if 'board' in v else ''} }},\n")
    f.write('} satisfies Record<string, StoryCell>;\nexport type StorySignId = keyof typeof STORY_CELLS;\n')
print(len(cells), 'signs')
