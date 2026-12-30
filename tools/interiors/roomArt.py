"""
The owner's accepted room pictures (art/interiors, 10 Dec 2026) -> one or two picture sheets per place (called by roomArt.ts).

For each picture: crop to the object itself (the masters show a bit of the cork, wall or door behind it), cut its outline into
the alpha, take the warm cast out of paper and of brass (the room's own lamps give the warmth), scale it for the size it hangs
at, and pack the place's pictures on 1024 pages. Dirt, curl, tape shadow and glass come from the card material, not from here.
  python3 -I tools/interiors/roomArt.py <art dir> <out dir>   -> <place>_<n>.png, blank_*.png, pages.json
"""
import json, os, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
MAX = 1024
PAD = 8

# place -> (pages, pictures). A unit loads the places its walls use; a picture hangs in one place's sheet only.
PLACES = {
    'corwin': (1, ['corwin_*', 'teddy_*']),
    'precinct': (2, ['precinct_*']),
    'hospital': (1, ['er_*', 'pennington_*']),
    'bank': (1, ['bank_*', 'ashgrove_*']),
    'flats': (1, ['carmen_*', 'delphine_*', 'hoarder_*']),
    'lisle': (1, ['lisle_*']),
    'penn': (1, ['penn_*']),
    'ballroom': (1, ['pennsylvanian_*']),
    'gc': (2, ['gc/*']),
    'roof': (1, ['fs_pigeon_*']),
    'bar44': (1, ['fs_caption_*']),
    'freight': (1, ['fs_lost_shoe_*']),
}
# plates the game letters itself (runtime/artCards.ts slatCardTexture): shipped as small single images, not on a sheet
BLANKS = ['gc/gate_plate_blank', 'gc/slat_blank', 'gc/slat_time_blank', 'gc/slat_track_blank']

R = lambda x0, y0, x1, y1: (x0, y0, x1, y1)
# crop: the object's box in fractions of the master; tape: strips of tape that reach past the paper; poly/oval: outline parts;
# r: corner radius (fraction of the short side); cork: also cut away what still matches the backing at the edges;
# gold: gold leaf on glass, the letters only; px: long side wanted on the 1024 page (before the page's common scale)
P = {
    'bank_fdic': dict(gold=(.05, .15, .96, .78), px=330), 'bank_hours': dict(gold=(.03, .12, .97, .84), px=360),
    'bank_notice_id': dict(crop=R(.005, .01, .995, .95), px=330), 'bank_rates': dict(crop=R(.005, .005, .995, .995), px=640),
    'bank_wait_here': dict(crop=R(.02, .02, .985, .85), r=.05, px=380), 'bank_xmas_club': dict(crop=R(.012, .008, .992, .992), px=430),
    'bank_next_window': dict(poly=[(.04, .1), (.52, .075), (.968, .1), (.975, .9), (.5, .925), (.05, .925)], px=280),
    'carmen_calendar': dict(crop=R(.028, .03, .962, .978), px=430, r=.015),
    'carmen_fridge': dict(poly=[(.066, .13), (.2, .12), (.4, .125), (.96, .118), (.965, .5), (.95, .925), (.84, .925), (.7, .9), (.55, .885), (.42, .87), (.3, .89), (.16, .87), (.045, .872), (.04, .5)], oval=[(.4, .055, .65, .27), (.5, .03, .66, .13)], px=300),
    'carmen_mail': dict(crop=R(.015, .025, .99, .97), r=.05, px=300), 'carmen_tv': dict(crop=R(.008, .006, .99, .992), r=.012, px=330),
    'corwin_floor_closed_notice': dict(crop=R(.012, .01, .968, .985), px=400, curl=.7),
    'corwin_lobby_picture': dict(crop=R(.015, .015, .985, .985), px=430, glass=1),
    'corwin_notice_bath': dict(crop=R(.008, .01, .992, .985), px=330), 'corwin_notice_elevator': dict(crop=R(.012, .01, .988, .99), px=330),
    'corwin_notice_no_visitors': dict(crop=R(.008, .012, .99, .985), px=330), 'corwin_notice_rent': dict(crop=R(.01, .01, .99, .99), px=320, curl=1),
    'corwin_notice_rules': dict(px=430, glass=1), 'corwin_main_power_sign': dict(crop=R(.008, .01, .992, .985), r=.04, px=330),
    'delphine_calendar': dict(crop=R(.028, .03, .97, .985), px=430, r=.015),
    'delphine_fridge': dict(poly=[(.06, .075), (.92, .072), (.925, .84), (.86, .962), (.45, .965), (.045, .965), (.05, .5)], oval=[(.405, .015, .585, .15)], px=300),
    'delphine_mail': dict(poly=[(.05, .36), (.1, .3), (.905, .3), (.955, .36), (.953, .955), (.05, .955)], tape=[R(.1, .065, .9, .45)], px=300),
    'er_clinic': dict(crop=R(.014, .08, .984, .94), tape=[R(.37, .02, .61, .12), R(.385, .88, .62, .99)], px=330),
    'er_memo_1': dict(crop=R(.025, .135, .975, .885), tape=[R(.295, .06, .7, .16), R(.31, .85, .715, .95)], px=250),
    'er_memo_2': dict(crop=R(.025, .072, .972, .94), tape=[R(.325, .02, .645, .105), R(.32, .9, .645, .985)], px=250),
    'er_memo_3': dict(crop=R(.025, .08, .975, .88), tape=[R(.28, .02, .69, .12), R(.28, .83, .69, .92)], px=250),
    'er_memo_4': dict(crop=R(.04, .083, .97, .915), tape=[R(.295, .025, .7, .125), R(.31, .88, .66, .96)], px=250),
    'er_memo_5': dict(crop=R(.025, .083, .975, .938), tape=[R(.33, .015, .645, .125), R(.33, .89, .645, .98)], px=250),
    'er_nursing_schedule': dict(crop=R(.02, .014, .975, .972), cork=1, px=430, curl=.6),
    'er_oxygen': dict(crop=R(.018, .085, .966, .935), tape=[R(.32, .025, .68, .14), R(.345, .85, .65, .975)], px=330),
    'er_poster_bp': dict(crop=R(.028, .02, .972, .972), px=420, curl=.5), 'er_poster_vd': dict(crop=R(.028, .02, .964, .966), px=420, curl=.5),
    'er_take_number': dict(crop=R(.012, .015, .985, .985), r=.06, px=300), 'er_doors': dict(crop=R(.012, .045, .985, .685), px=420),
    'er_triage_sign': dict(crop=R(.018, .15, .983, .745), px=440), 'pennington_triage_notice': dict(crop=R(.008, .04, .99, .705), px=360),
    'pennington_ambulance_sign': dict(crop=R(.006, .02, .994, .985), px=460),
    'fs_caption_before': dict(crop=R(.088, .083, .908, .927), px=420, glass=1), 'fs_lost_shoe_before': dict(crop=R(.005, .02, .995, .985), px=420),
    'fs_pigeon_commodore_after': dict(crop=R(.03, .16, .985, .985), px=500), 'fs_pigeon_commodore_before': dict(crop=R(.01, .02, .99, .99), px=500),
    'gc/booth_fascia': dict(px=420), 'gc/clock_dial': dict(oval=[(.017, .017, .983, .983)], px=360, glow=.55), 'gc/locker_plate': dict(crop=R(.01, .012, .99, .985), r=.09, px=230),
    'gc/oyster_closed': dict(crop=R(.186, .15, .81, .76), px=300, curl=.4), 'gc/phone_door': dict(crop=R(.05, .165, .958, .74), px=300, glow=1),
    'gc/sign_commuter_counter': dict(crop=R(.012, .13, .988, .83), r=.16, px=470), 'gc/sign_eastbound_cigar': dict(crop=R(.012, .095, .988, .915), px=440),
    'gc/sign_last_train_liquor': dict(crop=R(.008, .065, .988, .88), px=470, glow=1), 'gc/sign_trackside_news': dict(crop=R(.006, .1, .994, .895), px=470),
    'gc/sign_atlas_wire': dict(crop=R(.005, .015, .995, .985), px=470), 'gc/sign_gate_shine': dict(crop=R(.004, .01, .996, .99), px=420),
    'gc/sign_oyster_room': dict(crop=R(.004, .01, .996, .99), px=470), 'gc/sign_platform_flowers': dict(crop=R(.004, .015, .996, .985), px=440),
    'gc/window_closed': dict(crop=R(.01, .015, .99, .985), px=230), 'gc/window_commutation': dict(crop=R(.035, .015, .965, .985), px=230),
    'gc/window_information': dict(crop=R(.028, .015, .972, .985), px=230), 'gc/window_next_window': dict(crop=R(.01, .015, .99, .985), px=230),
    'gc/window_fare_notice_1': dict(crop=R(.01, .015, .985, .985), px=230), 'gc/window_fare_notice_2': dict(crop=R(.012, .015, .988, .985), px=230),
    'hoarder_hart_calendar_old': dict(crop=R(.012, .012, .975, .985), px=560), 'lisle_photo_ribboncut': dict(crop=R(.004, .004, .996, .994), px=560, glass=1),
    'lisle_door_goldleaf': dict(px=620), 'lisle_nameplate': dict(crop=R(.006, .015, .994, .985), px=330),
    'penn_wayfinding': dict(crop=R(.0, .13, 1, .895), px=520, glow=.8), 'penn_ind_tablet': dict(px=520), 'penn_information': dict(px=400, glow=.55),
    'penn_station_sign': dict(px=520, glow=.3), 'penn_7th_ave_exit': dict(px=520, glow=.3), 'penn_departures_board': dict(px=480),
    'penn_track_0': dict(px=460, glow=.3), 'penn_track_1': dict(px=460, glow=.3), 'penn_track_2': dict(px=460, glow=.3),
    'penn_police_post': dict(px=420), 'penn_amtrak_tickets': dict(px=480), 'penn_lirr_tickets': dict(px=480),
    'pennsylvanian_cafe_rouge': dict(px=620, glow=1), 'pennsylvanian_desk_sign': dict(px=480), 'pennsylvanian_bandstand_logo': dict(px=420),
    'precinct_duty_roster': dict(crop=R(.018, .016, .982, .98), cork=1, px=480, curl=.5),
    'precinct_notice_booking': dict(crop=R(.026, .168, .975, .83), px=430, curl=.4),
    'precinct_notice_desk': dict(crop=R(.02, .09, .98, .9), tape=[R(.35, .025, .63, .15), R(.35, .86, .61, .94)], px=400),
    'precinct_notice_loiter': dict(crop=R(.012, .035, .988, .975), cork=1, px=430, curl=.5), 'precinct_notice_property': dict(crop=R(.012, .016, .986, .975), cork=1, px=430, curl=.8),
    'precinct_pba_flyer': dict(crop=R(.012, .014, .982, .982), cork=1, px=400, curl=1), 'precinct_pin_map': dict(crop=R(.006, .012, .994, .965), cork=1, px=720),
    'precinct_wanted_1': dict(crop=R(.018, .02, .982, .982), cork=1, px=470, curl=.8), 'precinct_wanted_2': dict(crop=R(.018, .012, .982, .982), cork=1, px=470, curl=1),
    'precinct_wanted_3': dict(crop=R(.012, .01, .992, .99), px=470, curl=.5), 'precinct_desk_officer': dict(crop=R(.004, .01, .996, .985), px=330), 'precinct_plaque': dict(px=480),
    'teddy_academy_photo': dict(crop=R(.012, .015, .985, .985), px=360, glass=1), 'teddy_calendar': dict(crop=R(.012, .012, .985, .985), px=430),
}
for q in range(1, 9):
    P[f'precinct_memo_{q}'] = dict(crop=R(.02, .016, .975, .976), cork=1, px=340, curl=[1, .8, .9, 1, 0, 1.1, .7, .9][q - 1])

PAPER = ('calendar', 'fridge', 'mail', 'memo', 'notice', 'roster', 'schedule', 'clinic', 'oxygen', 'wanted', 'window_', 'oyster_closed', 'caption', 'poster', 'pin_map', 'academy', 'ribboncut', 'wait_here', 'next_window', 'floor_closed')
COLORED = ('memo_2', 'memo_3', 'memo_5', 'er_memo_4', 'poster_bp', 'poster_vd', 'carmen_mail', 'pba', 'no_visitors', 'notice_elevator', 'triage_notice')


def neutral(a, name):
    """Take the picture's own cast out: paper goes to an aged off-white, brass and wood lose the photo lamp's orange."""
    lum = a @ np.array([.3, .59, .11], np.float32)
    if any(k in name for k in PAPER) and not any(k in name for k in COLORED):
        sat = a.max(2) - a.min(2)
        sel = (lum > np.percentile(lum, 55)) & (sat < 110)
        if sel.sum() > 200:
            c = np.median(a[sel], 0); want = np.array([1.0, .972, .895], np.float32); g = want / (c / c.max()); g = g / (g @ np.array([.3, .59, .11]))
            g = 1 + (g - 1) * .85; a = a * np.clip(g, .75, 1.45)
    else:
        a = a * np.array([.965, 1.0, 1.085], np.float32)
    return np.clip(a, 0, 255)


def outline(name, w, h, o, seed):
    """Alpha of the object: its box or polygon with a slightly uneven cut, plus the tape strips and ovals (drawn 3x, then reduced)."""
    k = 3; m = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(m); rnd = random.Random(seed)
    def poly(pts, wob):
        q = []
        for i, (x, y) in enumerate(pts):
            x2, y2 = pts[(i + 1) % len(pts)]; n = 14
            for t in range(n): f = t / n; q.append(((x + (x2 - x) * f + (rnd.random() - .5) * wob) * w * k, (y + (y2 - y) * f + (rnd.random() - .5) * wob) * h * k))
        d.polygon(q, fill=255)
    if o.get('poly'): poly(o['poly'], .006)
    elif not o.get('oval') or o.get('crop'):
        x0, y0, x1, y1 = o.get('crop', (0, 0, 1, 1))
        if o.get('r'): d.rounded_rectangle([x0 * w * k, y0 * h * k, x1 * w * k, y1 * h * k], radius=o['r'] * min(w, h) * k, fill=255)
        elif o.get('cork') or o.get('tape'):
            c = .012; poly([(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)], .004)
        else: d.rectangle([x0 * w * k, y0 * h * k, x1 * w * k, y1 * h * k], fill=255)
    for t in o.get('tape', []): poly([(t[0], t[1]), (t[2], t[1] + .004), (t[2] - .004, t[3]), (t[0] + .006, t[3] - .003)], .005)
    for e in o.get('oval', []): d.ellipse([e[0] * w * k, e[1] * h * k, e[2] * w * k, e[3] * h * k], fill=255)
    return m.resize((w, h), Image.LANCZOS)


def cutcork(a, m):
    """What still looks like the backing and touches the outline goes too (corners the paper has lost)."""
    h, w = m.shape; b = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32)
    s = max(3, int(min(w, h) * .008)); rim = np.concatenate([b[:s].reshape(-1, 3), b[-s:].reshape(-1, 3), b[:, :s].reshape(-1, 3), b[:, -s:].reshape(-1, 3)])
    lum = rim @ np.array([.3, .59, .11], np.float32); back = np.median(rim[lum <= np.median(lum)], 0)
    near = np.sqrt(((b - back) ** 2).sum(2)) < 52
    band = np.zeros((h, w), bool); e = int(min(w, h) * .11); band[:e] = band[-e:] = True; band[:, :e] = band[:, -e:] = True; near &= band; near[:int(h * .1), int(w * .42):int(w * .58)] = False   # the tack in the middle stays
    grow = m < 128
    for _ in range(e):
        g = grow.copy(); g[1:] |= grow[:-1]; g[:-1] |= grow[1:]; g[:, 1:] |= grow[:, :-1]; g[:, :-1] |= grow[:, 1:]; g = grow | (g & near)
        if (g == grow).all(): break
        grow = g
    grow = np.asarray(Image.fromarray((grow * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)))
    return np.minimum(m, 255 - grow)


def load(name):
    f = next(p for p in (os.path.join(SRC, name + e) for e in ('.jpg', '.png')) if os.path.exists(p))
    im = Image.open(f); o = P.get(name, {})
    if im.mode == 'RGBA':   # gold leaf shipped with its own alpha
        a = np.asarray(im, np.float32); m = a[..., 3]; a = neutral(a[..., :3].copy(), name)
    else:
        a = np.asarray(im.convert('RGB'), np.float32); w, h = im.size
        if o.get('gold'):   # leaf letters on a dark pane: keep what is gold, let the room's glass be the glass
            lum = a @ np.array([.3, .59, .11], np.float32); m = np.clip((np.minimum(lum, (a[..., 0] - a[..., 2]) * 1.6) - 58) / 34, 0, 1) * 255
            g = o['gold']; hh, ww = m.shape; box = np.zeros_like(m); box[int(g[1] * hh):int(g[3] * hh), int(g[0] * ww):int(g[2] * ww)] = 1
            dens = np.asarray(Image.fromarray((m > 128).astype(np.uint8) * 255).filter(ImageFilter.BoxBlur(9)), np.float32); m = m * box * (dens > 34)   # specks on the pane go
            m = np.asarray(Image.fromarray(m.astype(np.uint8)).filter(ImageFilter.MaxFilter(3)), np.float32)
        else:
            m = np.asarray(outline(name, w, h, o, sum(map(ord, name))), np.float32)
            if o.get('cork'): m = np.asarray(cutcork(a, m.astype(np.uint8)), np.float32)
        a = neutral(a.copy(), name)
    solid = m > 200; mean = np.median(a[solid], 0) if solid.any() else a.mean((0, 1))
    a = np.where(m[..., None] > 40, a, mean)   # no backing color bleeding into the outline's mips
    ys, xs = np.where(m > 100); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return Image.fromarray(np.dstack([a, m]).astype(np.uint8)[y0:y1, x0:x1], 'RGBA')


def names(pats):
    out = []
    for p in pats:
        d, b = os.path.split(p)
        for f in sorted(os.listdir(os.path.join(SRC, d))):
            n = os.path.splitext(f)[0]; full = f'{d}/{n}' if d else n
            if '.' in f and n.startswith(b.rstrip('*')) and full not in BLANKS: out.append(full)
    return out


def pack(sizes, pages):
    """Shelves, tallest first; None when they do not fit."""
    order = sorted(sizes, key=lambda n: -sizes[n][1]); at = {}; shelves = []; used = [0] * pages
    for n in order:
        w, h = sizes[n][0] + PAD, sizes[n][1] + PAD; hit = None
        for s in shelves:
            if s['x'] + w <= MAX and h <= s['h'] and (hit is None or s['h'] < hit['h']): hit = s
        if hit is None:
            for pg in range(pages):
                if used[pg] + h <= MAX: hit = dict(p=pg, y=used[pg], x=0, h=h); shelves.append(hit); used[pg] += h; break
        if hit is None: return None
        at[n] = (hit['p'], hit['x'], hit['y']); hit['x'] += w
    return at, used


os.makedirs(OUT, exist_ok=True); out = {'places': {}, 'pics': {}}; seen = set()
for place, (pages, pats) in PLACES.items():
    ims = {n: load(n) for n in names(pats)}; seen |= set(ims); s = 1.35
    while True:
        sizes = {n: tuple(max(8, int(round(v * min(1, P.get(n, {}).get('px', 380) * s / max(im.size))))) for v in im.size) for n, im in ims.items()}
        fit = pack(sizes, pages) if max(v[0] for v in sizes.values()) + PAD <= MAX else None
        if fit: break
        s *= .97
    at, used = fit; H = [(max(8, u) + 7) // 8 * 8 for u in used if u]
    sheets = [Image.new('RGBA', (MAX, h), (120, 112, 98, 0)) for h in H]
    for n, im in ims.items():
        p, x, y = at[n]; w, h = sizes[n]; q = im.resize((w, h), Image.LANCZOS); hp = PAD // 2; full = Image.new('RGBA', (w + PAD, h + PAD))
        a = np.asarray(q); full = Image.fromarray(np.pad(a, ((hp, hp), (hp, hp), (0, 0)), 'edge'), 'RGBA'); sheets[p].paste(full, (x, y))
        o = P.get(n, {}); rec = dict(p=place, n=p, r=[x + hp, y + hp, w, h], a=round(w / h, 3))
        for k in ('glow', 'glass', 'curl'):
            if o.get(k): rec[k] = o[k]
        out['pics']['int.' + n.replace('/', '.')] = rec
    for i, sh in enumerate(sheets): sh.save(os.path.join(OUT, f'{place}_{i}.png'))
    out['places'][place] = [[MAX, h] for h in H]
    print(place, len(ims), 'pictures', H, 'scale %.2f' % s)
for n in BLANKS:
    im = Image.open(os.path.join(SRC, n + '.jpg')).convert('RGB'); w, h = im.size; c = .012; im = im.crop((int(w * c), int(h * c), int(w * (1 - c)), int(h * (1 - c)))); im.thumbnail((512, 512)); im.save(os.path.join(OUT, 'blank_' + n.split('/')[1] + '.webp'), quality=84); seen.add(n)
allp = names(['']) + names(['gc/']) + BLANKS
miss = set(allp) - seen
if miss: print('NOT PLACED', miss)
json.dump(out, open(os.path.join(OUT, 'pages.json'), 'w'))
print(len(out['pics']), 'on sheets,', len(BLANKS), 'blanks, of', len(set(allp)))
