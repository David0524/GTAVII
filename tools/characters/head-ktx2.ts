/**
 * Head maps → KTX2 tiers (9.4 texture blocker, PERF bd78e2ce: the cast's 2048² WebP maps upload uncompressed, ~21 MB each
 * with mips). Every head whose maps are 2048 masters gets <tex>_<m>.{512,1024,2048}.ktx2 + <tex>_<m>.json (tools/textures/
 * ktx2.ts), which src/render/Textures.ts loads by quality tier (Low 512, Medium 1024, High/Ultra 2048):
 *   _c colour (UASTC, sRGB: ETC1S put violet blotches on dark skin); _n normal (UASTC); _o: on packed ICT heads a data map (roughness, cavity, SSS weight in RGB,
 *   card alpha in A) as UASTC with alpha 255 outside the card triangles (Basis drops the RGB of alpha-0 texels: the face
 *   rendered black, cine-omaps.ts); on Rocketbox heads the card opacity map, colour-encoded.
 * Normal and data maps stop at 1024 except on the leads (hero surfaces, the encoder's policy).
 * Writes index.json `tiers: [maps]` per head (the runtime reads it to pick the KTX2 path).
 *   npx tsx tools/characters/head-ktx2.ts [id,id,...] [--min 1024 --tiers 512,1024]
 * --min: also heads whose masters are this small (lead_teddy's Rocketbox maps are 1024: they uploaded as RGBA8 WebP on Low,
 * 9.4 Low texture gate); --tiers: the tiers to encode (default 512,1024,2048).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readContainer, formatReady } from '../../src/characters/format.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), RB = path.join(ROOT, 'public/characters/rb');
const TMP = path.join(ROOT, 'tools/textures/scratch'); fs.mkdirSync(TMP, { recursive: true });
await formatReady();
const argv = process.argv.slice(2), opt = (k: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : undefined);
const only = argv[0] && !argv[0].startsWith('--') ? argv[0].split(',') : undefined;
const MIN = Number(opt('--min') ?? 2048), TIERS = opt('--tiers') ?? '512,1024,2048';
const ixPath = path.join(RB, 'index.json'), ix = JSON.parse(fs.readFileSync(ixPath, 'utf8')) as { heads: { id: string; tex?: string; lead?: string | null; tiers?: string[] }[] };
const size = (f: string) => Number(execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nprint(Image.open(sys.argv[1]).size[0])', f]).toString().trim());
const list: { src: string; out: string; kind: string; hero: boolean; fine?: boolean }[] = [];
const done: Record<string, string[]> = {};
for (const h of ix.heads) {
  if (h.tex || (only && !only.includes(h.id))) continue;
  const c = path.join(RB, `${h.id}_c.webp`);
  if (!fs.existsSync(c) || size(c) < MIN) continue;
  const buf = fs.readFileSync(path.join(RB, `${h.id}.bin`));
  const meta = readContainer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)).meta as { packed?: boolean };
  const hero = !!h.lead && !h.id.startsWith('lead_cast_'); // the leads' own heads (Delphine, the ICT Teddy/Nick variants)
  const maps: string[] = [];
  list.push({ src: c, out: path.join(RB, `${h.id}_c`), kind: 'color', hero, fine: true }); maps.push('c');
  const n = path.join(RB, `${h.id}_n.webp`); if (fs.existsSync(n)) { list.push({ src: n, out: path.join(RB, `${h.id}_n`), kind: 'normal', hero }); maps.push('n'); }
  const o = path.join(RB, `${h.id}_o.webp`);
  if (fs.existsSync(o)) {
    if (meta.packed) {
      // alpha 255 off the card triangles (cine-omaps.ts): card triangles = every vertex of kind > 0.5
      const c2 = readContainer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
      const shared = (c2.meta as { shared?: string }).shared, sh = shared ? readContainer(fs.readFileSync(path.join(RB, `${shared}.bin`)).buffer) : null;
      const B = (k: string) => (c2.blobs.get(k) ?? sh?.blobs.get(k)) as unknown as ArrayLike<number>;
      const uv = B('uv'), idx = B('idx'), kind = B('kind'), tris: number[] = [];
      for (let t = 0; t + 2 < idx.length; t += 3) if (kind[idx[t]] > 0.5 && kind[idx[t + 1]] > 0.5 && kind[idx[t + 2]] > 0.5) tris.push(idx[t], idx[t + 1], idx[t + 2]);
      const triFile = path.join(TMP, `${h.id}_cardtris.json`), png = path.join(TMP, `${h.id}_o_fixed.png`);
      fs.writeFileSync(triFile, JSON.stringify({ uv: tris.map((v) => [uv[v * 2] / 65535, uv[v * 2 + 1] / 65535]) }));
      execFileSync('python3', ['-I', '-c', `
import sys, json
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGBA'); W, H = im.size
uv = json.load(open(sys.argv[2]))['uv']
mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
for i in range(0, len(uv) - 2, 3):
    d.polygon([(u * W, (1 - v) * H) for u, v in uv[i:i + 3]], fill=255)
r, g, b, a = im.split()
Image.merge('RGBA', (r, g, b, Image.composite(a, Image.new('L', (W, H), 255), mask))).save(sys.argv[3])`, o, triFile, png]);
      list.push({ src: png, out: path.join(RB, `${h.id}_o`), kind: 'data', hero });
    } else list.push({ src: o, out: path.join(RB, `${h.id}_o`), kind: 'color', hero });
    maps.push('o');
  }
  done[h.id] = maps;
}
const lf = path.join(TMP, `head_ktx2_list_${process.pid}.json`); fs.writeFileSync(lf, JSON.stringify(list));
console.log(`${Object.keys(done).length} heads, ${list.length} maps`);
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/textures/ktx2.ts'), lf, '--tiers', TIERS, '--force'], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const h of ix.heads) if (done[h.id]) h.tiers = done[h.id];
fs.writeFileSync(ixPath, JSON.stringify(ix, null, 1));
console.log('index.json: tiers written');
