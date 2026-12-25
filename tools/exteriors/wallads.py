"""The sheet of things painted and pasted on walls (2048x2048 RGBA). Rows 1 to 5: painted wall ads and ghost signs, 4 a row, 512x256; rows 6 and 7: posters, 8 a row,
256x384. The artwork is the user's own (release Images002, clean and flat); here it gets its years: colors faded, blotches where the weather took the paint, rain streaks,
soot. The brick's joints and relief come from the material (nodes.ts), so they line up with a wall. Names are the game's parodies (content/brands.json).
  python3 -I tools/exteriors/wallads.py <folder with wall_*.png ...> -> public/textures/exteriors/signs/wallads.png (then atlasKtx2.ts)"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); ART = sys.argv[1]
W, H, PW, PH = 512, 256, 256, 384
# the order is the kit's (wallArt.ts): append, never reorder
WALLS = [('wall_shuffler', .42), ('wall_zissis', .5), ('wall_fumbels', .52), ('wall_chock_nerves', .4), ('wall_halpern', .45), ('wall_moribund', .55), ('wall_silverglass', .5), ('wall_lofts', .4),
         ('ghost_cigars', 1), ('ghost_harness', 1), ('ghost_corsets', 1), ('ghost_ice_coal', 1),
         ('wall_marlbrawl', .4), ('wall_kallis', .45), ('wall_kodger', .5), ('wall_panamity', .35), ('wall_rhinegilt', .5), ('wall_ghoul', .55), ('wall_confused_edison', .4)]
POSTERS = ['poster_wrestling', 'poster_dance_hall', 'poster_tenants_meeting', 'poster_roller', 'poster_moving_man', 'poster_lost_cat', 'poster_operators_meeting', 'poster_rock',
           'poster_soul', 'poster_ice', 'poster_block_party', 'poster_open_call', 'poster_horses', 'poster_psychic', 'poster_circus', 'poster_fight_blank']
rng = np.random.default_rng(1911); out = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0))
def noise(w, h, cx, cy):
    n = Image.fromarray((rng.random((max(2, h // cy + 1), max(2, w // cx + 1))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC); return np.asarray(n, float) / 255
def load(name, w, h):
    p = os.path.join(ART, name + '.png'); return None if not os.path.exists(p) else np.asarray(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), float) / 255
def fade(a, f, dust=(.60, .56, .50)):  # less color, blacks gone gray, whites gone cream
    y = (a @ np.array([.3, .59, .11]))[..., None]; a = y + (a - y) * (1 - .62 * f); a = np.where((a[..., 2:] > a[..., :1] * 1.15) & (a[..., 2:] > a[..., 1:2] * 1.1), y * .55 + a * np.array([.42, .62, .42]) + .035, a); a = .1 + a * (.76 - .14 * f); return a * (1 - .3 * f) + np.array(dust) * .3 * f
def put(rgb, alpha, x, y):
    out.paste(Image.fromarray((np.dstack([rgb, alpha]).clip(0, 1) * 255).astype('uint8'), 'RGBA'), (x, y))
for i, (name, f) in enumerate(WALLS):
    a = load(name, W, H)
    if a is None: print('not there yet:', name); continue
    big, mid, fine, run = noise(W, H, 90, 60), noise(W, H, 22, 18), noise(W, H, 3, 3), noise(W, H, 7, 170)
    if name.startswith('ghost'):  # only the white lead of the letters is left, and a breath of the ground
        bg = np.median(a[4:12, 4:-4].reshape(-1, 3), 0); let = np.clip(np.abs(a - bg).sum(2) / 1.1, 0, 1); rgb = np.where(let[..., None] > .4, np.array([.62, .59, .53]), fade(a, 1) * .7)
        al = (.1 + .42 * let) * np.clip(.25 + 1.5 * (big * .6 + mid * .4), 0, 1) * (.6 + .5 * fine)
    else:
        rgb = fade(a, f) * (1 - .3 * np.clip(run - .45, 0, 1) * 1.6)[..., None] * (.86 + .2 * mid)[..., None]; rgb *= np.linspace(.82, 1, H)[:, None, None]
        al = np.clip(1.16 - f * (.35 + 1.05 * np.clip(big * .55 + mid * .3 + fine * .3 - .28, 0, 1) * 1.5), .1, .96)
    e = np.minimum.outer(np.minimum(np.arange(H), H - 1 - np.arange(H)), np.full(W, 999)); e = np.minimum(e, np.minimum(np.arange(W), W - 1 - np.arange(W))[None, :]); al = al * np.clip((e - 2) / 3, 0, 1)
    put(rgb, al, (i % 4) * W, (i // 4) * H)
for i, name in enumerate(POSTERS):
    a = load(name, PW - 18, PH - 24)
    if a is None: print('not there yet:', name); continue
    a = np.pad(a, ((12, 12), (9, 9), (0, 0)), mode='edge')
    wr, mid, fine = noise(PW, PH, 60, 9), noise(PW, PH, 40, 50), noise(PW, PH, 2, 2); g = np.gradient(noise(PW, PH, 34, 12))[0] * 4  # rain wrinkles run across, paste shows as shade
    rgb = fade(a, .72, (.66, .61, .5)) * .95 * (.9 + .2 * noise(PW, PH, 90, 90))[..., None] * (1 + np.clip(g, -.2, .2) + (wr - .5) * .1 + (fine - .5) * .05)[..., None]
    for q in (.5, ): c = int(PH * q); rgb[c - 1:c + 1] *= .82; rgb[c + 1:c + 3] *= 1.07  # the fold it came with
    al = np.ones((PH, PW)); tear = noise(PW, PH, 26, 26); ed = np.minimum.outer(np.minimum(np.arange(PH), PH - 1 - np.arange(PH)), np.full(PW, 999)); ed = np.minimum(ed, np.minimum(np.arange(PW), PW - 1 - np.arange(PW))[None, :])
    al[ed < 1 + 5 * np.clip(tear - .55, 0, 1) * 2.2] = 0; put(rgb, al, (i % 8) * PW, 5 * H + (i // 8) * PH)
out.save(os.path.join(ROOT, 'public/textures/exteriors/signs/wallads.png'), optimize=True)
