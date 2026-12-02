/**
 * PBR material library builder (PBR step 2). Reads content/materials.json, fetches each CC0 set from ambientCG
 * (2K JPG zip, cached in tools/textures/masters/, gitignored), packs the maps and encodes them with ktx2.ts:
 *
 *   npx tsx tools/textures/materials.ts [--only id,id] [--force]
 *
 * Per set, public/textures/materials/<id>/:
 *   albedo  colour (Color × tint)                     ETC1S sRGB, 2K/1K/512
 *   normal  NormalGL (OpenGL +Y)                       UASTC linear, 1K/512
 *   orm     R = AO, G = roughness, B = metalness, A = height (displacement, for height-blend / parallax later)
 *                                                      UASTC linear, 1K/512
 * Missing maps default to AO 1, metalness 0, height 0.5. public/textures/materials/index.json lists the sets with
 * their tile size (metres per repeat) and licence, for src/render/MaterialLibrary.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

interface SetDef { id: string; source: string; /** metres per square repeat */ tile: number; tint?: [number, number, number]; use: string }
const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const force = args.includes('--force');
const lib = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/materials.json'), 'utf8')) as { sets: SetDef[] };
const MASTERS = path.join(ROOT, 'tools/textures/masters');
const OUT = path.join(ROOT, 'public/textures/materials');
fs.mkdirSync(MASTERS, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const list: { src: string; out: string; kind: 'color' | 'normal' | 'data' }[] = [];
for (const s of lib.sets) {
  if (only && !only.has(s.id)) continue;
  const dir = path.join(MASTERS, s.source);
  const zip = path.join(MASTERS, `${s.source}_2K-JPG.zip`);
  if (!fs.existsSync(zip)) {
    console.log(`fetch ${s.source}`);
    execFileSync('curl', ['-sfL', '--retry', '3', '-o', zip, `https://ambientcg.com/get?file=${s.source}_2K-JPG.zip`], { stdio: 'inherit' });
  }
  if (!fs.existsSync(dir)) { fs.mkdirSync(dir); execFileSync('unzip', ['-q', '-o', zip, '-d', dir]); }
  const packed = path.join(MASTERS, 'packed', s.id); fs.mkdirSync(packed, { recursive: true });
  if (force || !fs.existsSync(path.join(packed, 'orm.png'))) {
    // Pack with Pillow: albedo × tint, ORM(+height) from the separate greyscale maps.
    execFileSync('python3', ['-I', '-c', `
import sys, glob, os, json
from PIL import Image, ImageChops
d, out, tint = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
def find(tag):
    m = [f for f in glob.glob(os.path.join(d, '*.jpg')) + glob.glob(os.path.join(d, '*.png')) if f.rsplit('_', 1)[-1].split('.')[0] == tag]
    return m[0] if m else None
# Non-square sets (e.g. 2048x1024 brick) are tiled up to a square (the sets are seamless), so every set shares one
# size and can be assembled into texture arrays.
def sq(im):
    w, h = im.size; n = max(w, h)
    if w == h: return im
    out = Image.new(im.mode, (n, n))
    for x in range(0, n, w):
        for y in range(0, n, h): out.paste(im, (x, y))
    return out
col = sq(Image.open(find('Color')).convert('RGB')); size = col.size
if tint:
    r, g, b = col.split()
    col = Image.merge('RGB', [c.point(lambda v, k=k: min(255, int(v * k + 0.5))) for c, k in zip((r, g, b), tint)])
col.save(os.path.join(out, 'albedo.png'))
sq(Image.open(find('NormalGL')).convert('RGB')).resize(size).save(os.path.join(out, 'normal.png'))
def grey(tag, default):
    f = find(tag)
    return sq(Image.open(f).convert('L')).resize(size) if f else Image.new('L', size, default)
Image.merge('RGBA', [grey('AmbientOcclusion', 255), grey('Roughness', 160), grey('Metalness', 0), grey('Displacement', 128)]).save(os.path.join(out, 'orm.png'))
small = col.resize((64, 64), Image.BOX)
lin = lambda v: (v / 255) / 12.92 if v <= 10 else (((v / 255) + 0.055) / 1.055) ** 2.4
px = list(small.getdata()); mean = [round(sum(lin(p[c]) for p in px) / len(px), 4) for c in range(3)]
json.dump({'mean': mean}, open(os.path.join(out, 'stats.json'), 'w'))
print('packed', out, size, 'mean', mean)`, dir, packed, JSON.stringify(s.tint ?? null)], { stdio: 'inherit' });
  }
  const o = path.relative(ROOT, path.join(OUT, s.id));
  list.push({ src: path.relative(ROOT, path.join(packed, 'albedo.png')), out: `${o}/albedo`, kind: 'color' });
  list.push({ src: path.relative(ROOT, path.join(packed, 'normal.png')), out: `${o}/normal`, kind: 'normal' });
  list.push({ src: path.relative(ROOT, path.join(packed, 'orm.png')), out: `${o}/orm`, kind: 'data' });
}
const listFile = path.join(ROOT, 'tools/textures/scratch/materials.list.json');
fs.mkdirSync(path.dirname(listFile), { recursive: true });
fs.writeFileSync(listFile, JSON.stringify(list, null, 1));
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/textures/ktx2.ts'), listFile, ...(force ? ['--force'] : [])], { stdio: 'inherit', cwd: ROOT });

fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({
  licence: 'CC0 1.0 (ambientCG.com)',
  sets: lib.sets.map((s) => {
    const st = path.join(MASTERS, 'packed', s.id, 'stats.json');
    const mean = fs.existsSync(st) ? (JSON.parse(fs.readFileSync(st, 'utf8')) as { mean: number[] }).mean : undefined;
    return { id: s.id, tile: s.tile, source: s.source, use: s.use, mean };
  }),
}, null, 1));
console.log(`material library: ${lib.sets.length} sets → ${path.relative(ROOT, OUT)}`);
