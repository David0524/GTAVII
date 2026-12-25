/**
 * The owner's accepted room pictures (art/interiors) as the game loads them: one or two sheets per place, KTX2 at 1024 (High,
 * Ultra) and 512 (Low, Medium), plus src/interiors/roomArt.json (where each picture sits). The cropping, the outlines and the color
 * correction are in roomArt.py; the runtime side is src/interiors/runtime/roomArt.ts.
 *   npx tsx tools/interiors/roomArt.ts
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { encodeToKTX2 } from 'ktx2-encoder';

const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/textures/interiors/art');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'roomart-'));
console.log(execFileSync('python3', ['-I', path.join(import.meta.dirname, 'roomArt.py'), path.join(ROOT, 'art/interiors'), TMP]).toString());
type Pic = { p: string; n: number; r: number[]; a: number; glow?: number; glass?: number; curl?: number };
const pages = JSON.parse(fs.readFileSync(path.join(TMP, 'pages.json'), 'utf8')) as { places: Record<string, [number, number][]>; pics: Record<string, Pic> };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(TMP)) if (f.endsWith('.webp')) fs.copyFileSync(path.join(TMP, f), path.join(OUT, f));
const total: Record<number, number> = { 512: 0, 1024: 0 };
for (const [place, sizes] of Object.entries(pages.places)) for (let n = 0; n < sizes.length; n++) {
  const base = `${place}_${n}`, tiers = [512, 1024], bytes: Record<number, number> = {};
  for (const t of tiers) {
    const raw = path.join(TMP, 'a.raw');
    const [w, h] = execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]); s = int(sys.argv[3]) / 1024
if s != 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
im = im.transpose(Image.FLIP_TOP_BOTTOM); open(sys.argv[2], 'wb').write(im.tobytes()); print(*im.size)`, path.join(TMP, `${base}.png`), raw, String(t)]).toString().trim().split(' ').map(Number);
    const data = new Uint8Array(fs.readFileSync(raw));
    const ktx = await encodeToKTX2(new Uint8Array(1), { isUASTC: true, qualityLevel: 255, compressionLevel: 2, generateMipmap: true, needSupercompression: true, isSetKTX2SRGBTransferFunc: true, isPerceptual: true, enableRDO: true, rdoQualityLevel: 1.5, imageDecoder: async () => ({ data, width: w, height: h }) } as never);
    fs.writeFileSync(path.join(OUT, `${base}.${t}.ktx2`), ktx); bytes[t] = ktx.length; total[t] += ktx.length;
  }
  fs.writeFileSync(path.join(OUT, `${base}.json`), JSON.stringify({ kind: 'color', tiers, bytes }));
  console.log(base, sizes[n].join('x'), Object.entries(bytes).map(([t, b]) => `${t}: ${(b / 1024).toFixed(0)} KB`).join(', '));
}
// uv rects, v up (the encoder flips)
const uv = (q: Pic) => { const [W, H] = pages.places[q.p][q.n], [x, y, w, h] = q.r; return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H].map((v) => +v.toFixed(5)); };
const rows = Object.entries(pages.pics).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, q]) => `  ${JSON.stringify(id)}: ${JSON.stringify({ page: `${q.p}_${q.n}`, uv: uv(q), aspect: q.a, ...(q.glow ? { glow: q.glow } : {}), ...(q.glass ? { glass: q.glass } : {}), ...(q.curl ? { curl: q.curl } : {}) })}`);
fs.writeFileSync(path.join(ROOT, 'src/interiors/roomArt.json'), `{\n${rows.join(',\n')}\n}\n`);
fs.rmSync(TMP, { recursive: true });
console.log(`${rows.length} pictures; all sheets ${(total[1024] / 1048576).toFixed(1)} MB at 1024, ${(total[512] / 1048576).toFixed(1)} MB at 512`);
