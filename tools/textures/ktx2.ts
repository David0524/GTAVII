/**
 * Shared texture encoder (PBR/probe foundation, step 1; oversight 2026-12-02): master images → KTX2 (Basis Universal)
 * in quality tiers, so every stream ships 2K desktop / 1K / 512 phone textures at sane GPU memory.
 *
 *   npx tsx tools/textures/ktx2.ts <list.json> [--tiers 512,1024,2048] [--force]
 *
 * list.json: [{ "src": "masters/brick_albedo.png", "out": "public/textures/brick_albedo", "kind": "color", "hero"?: true }, ...]
 *   Tier policy (repo size): colour 2K/1K/512; normal/data 1K/512 unless `hero: true` (cutscene faces and garments,
 *   hero-car paint and interior). Masters stay out of git.
 *   kind 'color'  → ETC1S, sRGB transfer (albedo, emissive, decals): ~0.5–1 byte/px on the GPU
 *   kind 'normal' → UASTC + zstd, linear, normal-map mode (OpenGL +Y): ~1 byte/px, keeps the precision ETC1S loses
 *   kind 'data'   → UASTC + zstd, linear (ORM: R = AO, G = roughness, B = metalness; masks)
 * Writes <out>.<tier>.ktx2 for each tier not larger than the master (a 1K master gets 512 and 1024; never upscaled),
 * plus <out>.json { kind, tiers, bytes, gpuBytes } that the runtime (src/render/Textures.ts) reads to pick a tier.
 * Mipmaps are generated; the image is flipped at encode (compressed textures can't be flipped on upload).
 * Decoding and resizing use Pillow (Lanczos), as tools/characters/ktx2.ts does: Node has no image decoder.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { encodeToKTX2 } from 'ktx2-encoder';
import { gpuBytes, type TextureKind } from '../../src/render/textureTiers';

interface Entry { src: string; out: string; kind: TextureKind; /** hero close-up surface: data maps may keep the 2K tier */ hero?: boolean;
  /** colour as UASTC, not ETC1S: skin. ETC1S keeps one colour per 4x4 block from a small book, and on dark skin its blue was up to 11 levels of
   *  about 28 off: violet blotches on cheeks and temples, a green cast between them (24 Dec, tools/faces). Twice the GPU bytes, 4x the file */ fine?: boolean }
const args = process.argv.slice(2);
const listFile = args.find((a) => !a.startsWith('--'));
if (!listFile) { console.error('usage: tsx tools/textures/ktx2.ts <list.json> [--tiers 512,1024,2048] [--force]'); process.exit(2); }
const tiersArg = args.includes('--tiers') ? args[args.indexOf('--tiers') + 1] : '512,1024,2048';
const TIERS = tiersArg.split(',').map(Number).sort((a, b) => a - b);
const force = args.includes('--force');
const ROOT = path.resolve(import.meta.dirname, '../..');
const TMP = path.join(ROOT, 'tools/textures/scratch'); fs.mkdirSync(TMP, { recursive: true });
const list = JSON.parse(fs.readFileSync(listFile, 'utf8')) as Entry[];

/** Decode, resize to fit `size` (longest side, keeping aspect, multiple of 4) and flip; returns raw RGBA. */
function decode(src: string, size: number) {
  const raw = path.join(TMP, 'img.raw');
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
for (const e of list) {
  const src = path.resolve(ROOT, e.src), out = path.resolve(ROOT, e.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const probe = decode(src, 1 << 16);
  // repo-size policy (oversight 2026-12-02): colour up to 2K; normal/ORM capped at 1K unless the entry is a hero surface
  const cap = e.kind !== 'color' && !e.hero ? 1024 : Infinity;
  const tiers = TIERS.filter((t) => (t <= Math.max(probe.srcW, probe.srcH) && t <= cap) || t === TIERS[0]);
  const meta: { kind: TextureKind; tiers: number[]; bytes: Record<number, number>; gpuBytes: Record<number, number>; src: string; size: [number, number] } =
    { kind: e.kind, tiers: [], bytes: {}, gpuBytes: {}, src: e.src, size: [probe.srcW, probe.srcH] };
  for (const t of tiers) {
    const file = `${out}.${t}.ktx2`;
    const img = decode(src, t);
    if (!force && fs.existsSync(file) && fs.statSync(file).mtimeMs > fs.statSync(src).mtimeMs) {
      meta.tiers.push(t); meta.bytes[t] = fs.statSync(file).size; meta.gpuBytes[t] = gpuBytes(img.width, img.height, e.kind); continue;
    }
    const color = e.kind === 'color', small = color && !e.fine;
    const ktx = await encodeToKTX2(new Uint8Array(1), {
      isUASTC: !small, qualityLevel: 255, ...(e.fine ? { enableRDO: true, rdoQualityLevel: 1 } : {}), compressionLevel: 2, generateMipmap: true,
      needSupercompression: !small, isNormalMap: e.kind === 'normal', isSetKTX2SRGBTransferFunc: color, isPerceptual: color,
      imageDecoder: async () => ({ data: img.data, width: img.width, height: img.height }),
    } as never);
    fs.writeFileSync(file, ktx);
    meta.tiers.push(t); meta.bytes[t] = ktx.length; meta.gpuBytes[t] = gpuBytes(img.width, img.height, small ? e.kind : 'normal');
    total += ktx.length;
    console.log(`${path.relative(ROOT, file)}  ${img.width}x${img.height}  ${(ktx.length / 1024).toFixed(0)} KiB file, ~${(meta.gpuBytes[t] / 1048576).toFixed(1)} MiB GPU`);
  }
  fs.writeFileSync(`${out}.json`, JSON.stringify(meta));
}
console.log(`encoded ${list.length} textures, ${(total / 1048576).toFixed(1)} MiB written`);
