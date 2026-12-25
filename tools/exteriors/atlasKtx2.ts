/**
 * Exteriors' sign and prop atlases → KTX2 tiers (9.4 blocker, PERF bd78e2ce: 11 atlases went up as uncompressed RGBA8
 * 1024² PNGs, ~61 MB on Low). Writes, next to each PNG master in public/textures/exteriors/signs/:
 *   <name>.512.ktx2, <name>.1024.ktx2 and <name>.json { kind: 'color', tiers, bytes, gpuBytes }
 * in the layout src/render/Textures.ts loadTexture() reads (tier by quality: Low 512, High/Ultra 1024; sRGB, flipped at
 * encode like tools/textures/ktx2.ts). The PNGs stay as masters and as loadTexture's fallback.
 *   UASTC + zstd (≈1 B/px on the GPU, BC7/ASTC) for the lettered atlases, where ETC1S smears thin strokes;
 *   ETC1S (≈0.5–1 B/px) for the noisy ones where it holds (subway tags, newspapers).
 *   npx tsx tools/exteriors/atlasKtx2.ts [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { encodeToKTX2 } from 'ktx2-encoder';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DIR = path.join(ROOT, 'public/textures/exteriors/signs');
const TMP = path.join(ROOT, 'tools/exteriors/scratch'); fs.mkdirSync(TMP, { recursive: true });
const force = process.argv.includes('--force');
/** name → codec */
const ATLASES: Record<string, 'uastc' | 'etc1s'> = {
  signs2: 'uastc', wallads: 'uastc', propsigns: 'uastc', fascia: 'uastc', winsigns: 'uastc', neon: 'uastc', upperletters: 'uastc', lettering: 'uastc', story: 'uastc',
  subwaygraf: 'etc1s', papers: 'etc1s',
};
const TIERS = [512, 1024], LARGE: Record<string, number[]> = { winsigns: [2048], story: [2048], wallads: [2048], upperletters: [2048] }; // (144 cards: at 1024 a card a step away was 85 pixels)

function decode(src: string, size: number) {
  const raw = path.join(TMP, 'atlas.raw');
  const dims = execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
s = int(sys.argv[3]); w, h = im.size; k = min(1.0, s / max(w, h))
W, H = max(4, int(round(w * k / 4)) * 4), max(4, int(round(h * k / 4)) * 4)
if (W, H) != (w, h): im = im.resize((W, H), Image.LANCZOS)
im = im.transpose(Image.FLIP_TOP_BOTTOM)
open(sys.argv[2], 'wb').write(im.tobytes()); print(W, H, w, h)`, src, raw, String(size)]).toString().trim().split(' ').map(Number);
  return { data: new Uint8Array(fs.readFileSync(raw)), width: dims[0], height: dims[1], srcW: dims[2], srcH: dims[3] };
}

let total = 0;
for (const [name, codec] of Object.entries(ATLASES)) {
  const src = path.join(DIR, `${name}.png`);
  if (!fs.existsSync(src)) { console.warn('missing', src); continue; }
  const meta = { kind: 'color', codec, tiers: [] as number[], bytes: {} as Record<number, number>, gpuBytes: {} as Record<number, number>, src: path.relative(ROOT, src), size: [0, 0] };
  for (const t of [...TIERS, ...(LARGE[name] ?? [])]) {
    const img = decode(src, t); meta.size = [img.srcW, img.srcH];
    if (t > Math.max(img.srcW, img.srcH) && t !== TIERS[0]) continue;
    const file = path.join(DIR, `${name}.${t}.ktx2`);
    let len: number;
    if (!force && fs.existsSync(file) && fs.statSync(file).mtimeMs > fs.statSync(src).mtimeMs) len = fs.statSync(file).size;
    else {
      const uastc = codec === 'uastc';
      const ktx = await encodeToKTX2(new Uint8Array(1), {
        isUASTC: uastc, qualityLevel: 255, compressionLevel: 2, generateMipmap: true, needSupercompression: uastc,
        isSetKTX2SRGBTransferFunc: true, isPerceptual: true,
        imageDecoder: async () => ({ data: img.data, width: img.width, height: img.height }),
      } as never);
      fs.writeFileSync(file, ktx); len = ktx.length; total += len;
    }
    // GPU: UASTC → BC7/ASTC 1 B/px; ETC1S with alpha → BC3/ETC2-EAC 1 B/px; mips ×4/3
    const gpu = Math.round(img.width * img.height * 1 * 4 / 3);
    meta.tiers.push(t); meta.bytes[t] = len; meta.gpuBytes[t] = gpu;
    console.log(`${name}.${t}.ktx2  ${codec}  ${img.width}x${img.height}  ${(len / 1024).toFixed(0)} KiB file, ~${(gpu / 1048576).toFixed(2)} MiB GPU (RGBA8 was ${(img.width * img.height * 4 * 4 / 3 / 1048576).toFixed(2)})`);
  }
  fs.writeFileSync(path.join(DIR, `${name}.json`), JSON.stringify(meta));
}
console.log(`wrote ${(total / 1048576).toFixed(2)} MiB`);
