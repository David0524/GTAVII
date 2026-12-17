/**
 * Stitch gate, automated (oversight after board 148): renders each ICT cast head at the 50 mm in-game 3/4
 * (?zoom=p50&q=1) with ?neckdbg, where our skin's back faces draw pure yellow (render/materials.ts), and counts the
 * yellow pixels. A skin back face in view is a hole: our neck's inside seen through the head's edge dissolve or past a
 * cut. Gate: 0 per head.
 *   npx tsx tools/characters/neck-backfaces.ts [ids file | id,id,...] [--w 900 --h 1200] [--extra "&oldnecktop"]
 * Writes shots/characters/neck_backfaces.json and prints one line per head.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const src = args[0] && !args[0].startsWith('--') ? args[0] : undefined;
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/characters/ict_leads.json'), 'utf8')) as Record<string, { status?: string }>;
const ids = src && fs.existsSync(src) ? fs.readFileSync(src, 'utf8').split(/\s+/).filter(Boolean).map((s) => s.replace(/^cast_/, ''))
  : src ? src.split(',') : Object.keys(spec).filter((k) => k.startsWith('cast_') && (/board 137/.test(spec[k].status ?? '') || k === 'cast_carl_mayhew')).map((k) => k.slice(5));
const W = +opt('w', '900'), H = +opt('h', '1200'), extra = opt('extra', '');
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'neckbf-'));

/** minimal PNG decoder: 8-bit RGB/RGBA, non-interlaced (what Chromium screenshots are) */
function decodePNG(buf: Buffer) {
  let p = 8, w = 0, h = 0, ct = 0; const idat: Buffer[] = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[12] !== 0) throw new Error('unsupported PNG'); ct = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error(`PNG colour type ${ct}`);
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y > 0 ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * stride + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}

const urls = ids.map((id) => `/?characters=1&scene=cast&t=1&zoom=p50&q=1&atmo=day&focus=0&neckdbg&ids=char.${id}${extra}`);
const outs = ids.map((id) => path.join(tmp, `${id}.png`));
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/characters/shot.ts'), '--url', urls.join('|'), '--out', outs.join('|'), '--w', String(W), '--h', String(H), '--timeout', '900000', '--logs', '0'], { cwd: ROOT, stdio: 'ignore', timeout: 3 * 3600 * 1000 });
const res: Record<string, number> = {}, allRes: Record<string, number> = {};
let fails = 0;
for (let i = 0; i < ids.length; i++) {
  const { px, bpp, w, h } = decodePNG(fs.readFileSync(outs[i]));
  // only yellow within R px of the head's own pixels (?neckdbg paints it red fading to blue: green low): skin under a
  // garment that shows its back face at a collar edge or a shoulder is a garment-fit issue, not the stitch
  const R = Math.round(20 * W / 900), N = w * h, head = new Uint8Array(N), near = new Uint8Array(N), tmpm = new Uint8Array(N);
  const yellow = (k: number) => { const r = px[k * bpp], g = px[k * bpp + 1], b = px[k * bpp + 2]; return r > 170 && g > 165 && Math.abs(r - g) < 14 && b < g * 0.6; }; // (tone mapped: pure yellow lands near (230, 226, 106))
  for (let k = 0; k < N; k++) { const r = px[k * bpp], g = px[k * bpp + 1], b = px[k * bpp + 2]; head[k] = g < 30 && (r - g > 120 || b - g > 120) ? 1 : 0; /* (saturated: a red shirt in shadow is not the head) */ }
  // dilate (separable box max)
  for (let y = 0; y < h; y++) { let c = 0; for (let x = -R; x < w; x++) { if (x + R < w && head[y * w + x + R]) c++; if (x - R - 1 >= 0 && head[y * w + x - R - 1]) c--; if (x >= 0) tmpm[y * w + x] = c > 0 ? 1 : 0; } }
  for (let x = 0; x < w; x++) { let c = 0; for (let y = -R; y < h; y++) { if (y + R < h && tmpm[(y + R) * w + x]) c++; if (y - R - 1 >= 0 && tmpm[(y - R - 1) * w + x]) c--; if (y >= 0) near[y * w + x] = c > 0 ? 1 : 0; } }
  let n = 0, all = 0;
  for (let k = 0; k < N; k++) if (yellow(k)) { all++; if (near[k]) n++; }
  allRes[ids[i]] = all;
  res[ids[i]] = n; if (n > 0) fails++;
  console.log(`${n > 0 ? 'FAIL' : 'ok  '} ${ids[i].padEnd(22)} ${n} yellow px at the stitch (${all} in frame)`);
}
console.log(`${fails} of ${ids.length} heads show our skin's back faces (gate: 0)`);
fs.writeFileSync(path.join(ROOT, 'shots/characters/neck_backfaces.json'), JSON.stringify({ w: W, h: H, extra, view: 'p50 q=1', heads: res, inFrame: allRes, fails }, null, 1));
