/**
 * Cine LOD (Low cutscene cast): 1024 KTX2 of the ICT heads' packed `_o` maps. Skin texels keep roughness / cavity / SSS weight
 * in RGB with alpha 0, and Basis drops the RGB of alpha-0 texels (the face rendered black, cavity 0). Alpha only matters on
 * the card hair, so every texel outside the head's card triangles (their UVs, rasterised) gets alpha 255; card texels keep
 * theirs. Writes a temp PNG per head and encodes it with tools/textures/ktx2.ts (kind 'data', tier 1024).
 *   npx tsx tools/characters/cine-omaps.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readContainer, formatReady } from '../../src/characters/format.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), RB = path.join(ROOT, 'public/characters/rb');
const TMP = path.join(ROOT, 'tools/textures/scratch'); fs.mkdirSync(TMP, { recursive: true });
await formatReady();
const ix = JSON.parse(fs.readFileSync(path.join(RB, 'index.json'), 'utf8')).heads as { id: string; cine?: string[]; tex?: string }[];
const list: { src: string; out: string; kind: string; hero: boolean }[] = [];
for (const h of ix) {
  if (!h.cine?.includes('o') || h.tex) continue;
  const buf = fs.readFileSync(path.join(RB, `${h.id}.bin`));
  const c = readContainer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  if (!c.meta.packed) continue; // Rocketbox heads: _o is the card opacity map only, colour-encoded as it is
  let uv = c.blobs.get('uv') as Uint16Array | undefined, idx = c.blobs.get('idx') as ArrayLike<number> | undefined;
  if (!uv || !idx) { const sh = c.meta.shared && fs.existsSync(path.join(RB, `${c.meta.shared}.bin`)) ? readContainer(fs.readFileSync(path.join(RB, `${c.meta.shared}.bin`)).buffer) : null; uv ??= sh?.blobs.get('uv') as Uint16Array; idx ??= sh?.blobs.get('idx') as unknown as ArrayLike<number>; }
  // card triangles: every vertex of kind > 0.5 (heads/rocketbox.ts isCard: the shader reads _o's alpha only there)
  let kind = c.blobs.get('kind') as Uint8Array | undefined;
  if (!kind && c.meta.shared) kind = readContainer(fs.readFileSync(path.join(RB, `${c.meta.shared}.bin`)).buffer).blobs.get('kind') as Uint8Array;
  const I = idx as ArrayLike<number>, tris: number[] = [];
  for (let t = 0; t + 2 < I.length; t += 3) if (kind![I[t]] > 0.5 && kind![I[t + 1]] > 0.5 && kind![I[t + 2]] > 0.5) tris.push(I[t], I[t + 1], I[t + 2]);
  const triFile = path.join(TMP, `${h.id}_cardtris.json`);
  fs.writeFileSync(triFile, JSON.stringify({ uv: Array.from(tris, (v) => [uv![v * 2] / 65535, uv![v * 2 + 1] / 65535]) }));
  const png = path.join(TMP, `${h.id}_o_cine.png`);
  execFileSync('python3', ['-I', '-c', `
import sys, json
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGBA'); W, H = im.size
uv = json.load(open(sys.argv[2]))['uv']
mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
for i in range(0, len(uv) - 2, 3):
    # texture v runs up (WebP loaded with flipY): row = (1 - v) * H
    d.polygon([(u * W, (1 - v) * H) for u, v in uv[i:i + 3]], fill=255)
r, g, b, a = im.split()
keep = Image.composite(a, Image.new('L', (W, H), 255), mask)
Image.merge('RGBA', (r, g, b, keep)).save(sys.argv[3])
print(sys.argv[1].split('/')[-1], 'card px', sum(1 for p in mask.getdata() if p))`, path.join(RB, `${h.id}_o.webp`), triFile, png], { stdio: 'inherit' });
  list.push({ src: png, out: path.join(RB, `${h.id}_o`), kind: 'data', hero: true });
}
const lf = path.join(TMP, 'cine_o_list.json'); fs.writeFileSync(lf, JSON.stringify(list));
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/textures/ktx2.ts'), lf, '--tiers', '1024', '--force'], { stdio: 'inherit' });
