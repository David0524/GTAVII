#!/usr/bin/env python3
"""GPU texture bytes by category from a run.ts --gl summary.

usage: texcat.py perf-out/<run> [perf-out/<run> ...]

Estimate per bucket = w*h*bpt*(1.33 if mips)*(6 if cube), with bytes per texel by GL format
(ETC2 RGB 0.5, ETC2 RGBA / ASTC 4x4 1, R8 1, RGBA8 4, RGBA16F 8, RGBA32F 16, depth 4).
Render targets: any depth format, and a single-level (or cube) bucket whose size matches a texNames
entry named RT / Depth / ShadowMap / PMREM. Everything else is a texture. Texture arrays (texStorage3D) are listed
when the run exported arrayList; older runs only have the top-25 2D buckets and no arrays.
"""
import json, re, sys

BPT = {36283: .5, 36284: .5, 36285: 1, 36286: 1, 37492: .5, 37493: .5, 37494: .5, 37495: .5, 36196: .5, 33776: .5, 33777: .5, 35916: .5, 35917: .5,
       37496: 1, 37497: 1, 37808: 1, 37840: 1, 33778: 1, 33779: 1, 36492: 1, 36493: 1,
       33321: 1, 33323: 2, 33325: 2, 33326: 4, 33327: 4, 33328: 8, 33330: 4,
       32856: 4, 35907: 4, 32849: 3, 34842: 8, 34836: 16, 35898: 4, 35901: 4,
       33189: 2, 33190: 4, 35056: 4, 36012: 4, 36013: 8}
DEPTH = {33189, 33190, 35056, 36012, 36013}
RTNAME = re.compile(r'\bRT\b|Depth|ShadowMap|PMREM')


def notes(run):
    s = json.load(open(f'{run}/summary.json'))
    n = s['meta']['notes']
    g = json.loads(n['gl'])
    names = json.loads(n.get('texNames') or '[]') or []
    return s, g, names


def main(run):
    s, g, names = notes(run)
    rtsizes = set()
    for nm, _c in names:
        m = re.search(r'(\d+)x(\d+)', nm)
        if m and RTNAME.search(nm):
            rtsizes.add(f'{m[1]}x{m[2]}')
    full = 'arrayList' in g
    # a colour buffer allocated outside backend.createTexture has no name; the same size as a depth buffer = a render
    # target with mips (vegetation/Impostors.ts albedoRT + normalRT, 1024x768)
    dsizes = {re.match(r'\d+x\d+', k)[0] for k, _ in g['tex2d'] if int(re.search(r' f(\d+)', k)[1]) in DEPTH}
    named = {re.search(r'\d+x\d+', nm)[0] for nm, _ in names if re.search(r'\d+x\d+', nm)}
    cats = {'texture': [], 'rt': []}
    for k, (cnt, _rgba) in g['tex2d']:
        m = re.match(r'(\d+)x(\d+) lv(\d+) f(\d+)( cube)?', k)
        w, h, lv, f, cube = int(m[1]), int(m[2]), int(m[3]), int(m[4]), bool(m[5])
        mb = cnt * w * h * BPT.get(f, 4) * (1.33 if lv > 1 else 1) * (6 if cube else 1) / 1048576
        cat = 'rt' if f in DEPTH or (f'{w}x{h}' in dsizes and f'{w}x{h}' not in named) or (f'{w}x{h}' in rtsizes and (lv == 1 or cube)) else 'texture'
        cats[cat].append((mb, cnt, k))
    arr = []
    for k, (cnt, _rgba) in g.get('arrayList') or []:
        m = re.match(r'(\d+)x(\d+)x(\d+) lv(\d+) f(\d+)', k)
        w, h, d, lv, f = map(int, m.groups())
        arr.append((cnt * w * h * d * BPT.get(f, 4) * (1.33 if lv > 1 else 1) / 1048576, cnt, k))
    tex = sum(x[0] for x in cats['texture'])
    rt = sum(x[0] for x in cats['rt'])
    am = sum(x[0] for x in arr)
    b = s['meta'].get('build', {})
    print(f"## {run.split('/')[-1]}  head {str(b.get('head', '?'))[:8]} tree {str(b.get('tree', '?'))[:8]}  "
          f"({'full histogram, deletions subtracted' if full else 'top-25 2D buckets, created only'})")
    print(f"GL textures created {g['created'].get('Texture')} deleted {g['deleted'].get('Texture', 0)}")
    print(f"textures 2D {tex:.1f} MB + arrays {am:.1f} MB = **{tex + am:.1f} MB**   render targets {rt:.1f} MB")
    for title, rows in (('textures 2D', cats['texture']), ('arrays', arr), ('render targets', cats['rt'])):
        rows.sort(reverse=True)
        print(f'  {title}: ' + '; '.join(f'{k} ×{c} {mb:.1f}' for mb, c, k in rows[:14]))
    print()


if __name__ == '__main__':
    for r in sys.argv[1:]:
        main(r.rstrip('/'))
