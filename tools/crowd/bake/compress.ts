/**
 * The pool's pictures as the game loads them: <i>.webp + <i>_m.webp (hair mask) -> <i>.ktx2, one picture a person with mips.
 *   npx tsx tools/crowd/bake/compress.ts <pool dir> [--lanes 3]      (the pool dir is the copy run.ts --pack --copy made)
 * ETC1S. On the GPU a picture with alpha takes 1 byte a pixel either way (262 KB with mips; 1050 KB uncompressed). Six people,
 * against the originals: ETC1S 41 KB a file, front of the head 34.5-37.8 dB, 0.03% of the mask's texels change side; UASTC with
 * RDO 110 KB, 38.0-44.6 dB, 0.01%. Side by side at 12x the faces look the same, and nobody sees these nearer than about 8 m.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { encodeToKTX2 } from 'ktx2-encoder';

const args = process.argv.slice(2), dir = path.resolve(args[0]), arg = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), lanes = +arg('--lanes', '3'), lane = +arg('--lane', '-1');
const ids = fs.readdirSync(dir).filter((f) => /^\d+\.webp$/.test(f)).map((f) => parseInt(f)).sort((a, b) => a - b);
if (lane < 0) {
  const codes = await Promise.all(Array.from({ length: lanes }, (_, k) => new Promise<number>((r) => spawn('npx', ['tsx', import.meta.filename, dir, '--lanes', String(lanes), '--lane', String(k)], { stdio: ['ignore', 'ignore', 'inherit'] }).on('exit', (c) => r(c ?? 1)))));
  const out = fs.readdirSync(dir).filter((f) => f.endsWith('.ktx2')); console.log(`${out.length} pictures, ${(out.reduce((t, f) => t + fs.statSync(path.join(dir, f)).size, 0) / 1048576).toFixed(1)} MiB`); process.exit(Math.max(...codes));
}
const PY = `
import sys
from PIL import Image
a = Image.open(sys.argv[1]).convert('RGB'); a.putalpha(Image.open(sys.argv[2]).convert('L')); a = a.transpose(Image.FLIP_TOP_BOTTOM)
open(sys.argv[3], 'wb').write(a.tobytes()); print(*a.size)`;
for (const i of ids.filter((_, k) => k % lanes === lane)) {
  const f = (e: string) => path.join(dir, i + e), raw = f('.raw'), [width, height] = execFileSync('python3', ['-I', '-c', PY, f('.webp'), f('_m.webp'), raw]).toString().trim().split(' ').map(Number);
  const data = new Uint8Array(fs.readFileSync(raw)); fs.unlinkSync(raw);
  fs.writeFileSync(f('.ktx2'), await encodeToKTX2(new Uint8Array(1), { isUASTC: false, qualityLevel: 255, compressionLevel: 2, generateMipmap: true, isSetKTX2SRGBTransferFunc: true, isPerceptual: true, imageDecoder: async () => ({ data, width, height }) } as never));
  fs.unlinkSync(f('.webp')); fs.unlinkSync(f('_m.webp'));
}
process.exit(0);
