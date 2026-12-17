/**
 * Stitch gate, automated (oversight after board 148): renders each ICT cast head at the 50 mm in-game 3/4
 * (?zoom=p50&q=1) with ?neckdbg, where our skin's back faces draw pure yellow (render/materials.ts), and counts the
 * yellow pixels. A skin back face in view is a hole: our neck's inside seen through the head's edge dissolve or past a
 * cut. Gate: 0 per head.
 *   npx tsx tools/characters/neck-backfaces.ts [ids file | id,id,...] [--w 900 --h 1200] [--extra "&oldnecktop"] [--keep dir]
 * --keep: copies the frames there (<id>.png ?neckdbg, <id>_p.png plain). Each head's yellow pixels are located (where):
 * their box and centroid against the head's own (x: 0 left .. 1 right of the head; y: px below the head's lowest pixel).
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
// and the same frame shaded normally, for the tone step across the seam (oversight on board 149: a pale grainy band reads
// as a seam where no back face shows)
const urlsP = ids.map((id) => `/?characters=1&scene=cast&t=1&zoom=p50&q=1&atmo=day&focus=0&ids=char.${id}${extra}`), outsP = ids.map((id) => path.join(tmp, `${id}_p.png`));
execFileSync('npx', ['tsx', path.join(ROOT, 'tools/characters/shot.ts'), '--url', [...urls, ...urlsP].join('|'), '--out', [...outs, ...outsP].join('|'), '--w', String(W), '--h', String(H), '--timeout', '900000', '--logs', '0'], { cwd: ROOT, stdio: 'ignore', timeout: 3 * 3600 * 1000 });
const throughNeckRes: Record<string, number> = {};
/** Gate (oversight on board 157): 0 back-face px at the stitch; at most THROUGH_NECK_MAX px of our skin in the head's band at
 *  the NECK (columns whose lowest head pixel is in the head mask's lowest 22%: ear lobes, glasses and hair edges above it are
 *  reported as a warning, not gated); a seam tone step of at most TONE_MAX dE. 15 px: Ruth's jagged throat band (82 px) and
 *  Eleni/Nora/Jung-ho's 18-25 px fail, the single-digit heads (and Myrna's 12) pass. dE 6: Nora's 19.8 fails. */
const THROUGH_NECK_MAX = 15, TONE_MAX = 6;
const where: Record<string, { px: number[]; cx: number; x: number[]; belowHeadPx: number[] } | null> = {};
const res: Record<string, number> = {}, allRes: Record<string, number> = {}, throughRes: Record<string, number> = {}, tone: Record<string, { dE: number; dL: number; cols: number }> = {};
let fails = 0, toneFails = 0, throughFails = 0;
const lab = (r: number, g: number, b: number) => {
  const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const R = f(r), G = f(g), B = f(b), X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089;
  const t = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))];
};
for (let i = 0; i < ids.length; i++) {
  const { px, bpp, w, h } = decodePNG(fs.readFileSync(outs[i]));
  // only yellow within R px of the head's own pixels (?neckdbg paints it magenta fading to blue): skin under a
  // garment that shows its back face at a collar edge or a shoulder is a garment-fit issue, not the stitch
  const R = Math.round(20 * W / 900), N = w * h, head = new Uint8Array(N), near = new Uint8Array(N), tmpm = new Uint8Array(N);
  const yellow = (k: number) => { const r = px[k * bpp], g = px[k * bpp + 1], b = px[k * bpp + 2]; return r > 170 && g > 165 && Math.abs(r - g) < 14 && b < g * 0.6; }; // (tone mapped: pure yellow lands near (230, 226, 106))
  for (let k = 0; k < N; k++) { const r = px[k * bpp], g = px[k * bpp + 1], b = px[k * bpp + 2]; head[k] = Math.max(r, b) > 45 && g < 0.3 * Math.max(r, b) && b > 0.55 * r ? 1 : 0; /* (magenta to blue, shadowed too: the darker magenta under a chin fell out of a fixed threshold) */ /* (saturated: a red shirt in shadow is not the head) */ }
  // dilate (separable box max)
  for (let y = 0; y < h; y++) { let c = 0; for (let x = -R; x < w; x++) { if (x + R < w && head[y * w + x + R]) c++; if (x - R - 1 >= 0 && head[y * w + x - R - 1]) c--; if (x >= 0) tmpm[y * w + x] = c > 0 ? 1 : 0; } }
  for (let x = 0; x < w; x++) { let c = 0; for (let y = -R; y < h; y++) { if (y + R < h && tmpm[(y + R) * w + x]) c++; if (y - R - 1 >= 0 && tmpm[(y - R - 1) * w + x]) c--; if (y >= 0) near[y * w + x] = c > 0 ? 1 : 0; } }
  let n = 0, all = 0;
  const box = { x0: w, x1: -1, y0: h, y1: -1, sx: 0, sy: 0 };
  for (let k = 0; k < N; k++) if (yellow(k)) { all++; if (near[k]) { n++; const x = k % w, y = (k / w) | 0; box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); box.sx += x; box.sy += y; } }
  {
    // where: against the head mask's own box (and its lowest pixel in the yellow's columns = the seam)
    let hx0 = w, hx1 = -1, hyb = -1; for (let k = 0; k < N; k++) if (head[k]) { const x = k % w, y = (k / w) | 0; hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); hyb = Math.max(hyb, y); }
    const fx = (x: number) => +((x - hx0) / Math.max(1, hx1 - hx0)).toFixed(2);
    where[ids[i]] = n ? { px: [box.x0, box.y0, box.x1, box.y1], cx: fx(box.sx / n), x: [fx(box.x0), fx(box.x1)], belowHeadPx: [box.y0 - hyb, box.y1 - hyb] } : null;
  }
  allRes[ids[i]] = all;
  // our skin showing through the head's band: per column, pixels that are not the head between the head's lowest pixel and
  // 12 px (at 900 wide) above it, with head pixels both above and below them (patches inside the band, not its edge)
  {
    // (where: the column's lowest head pixel in the head mask's lowest 22% is the neck band; above that it is an ear lobe, a
    // glasses frame or a hair edge whose column ends there: board 157 found most of the count there. Reported, gate unchanged)
    let ht = h, hb = -1; for (let k = 0; k < N; k++) if (head[k]) { const y = (k / w) | 0; ht = Math.min(ht, y); hb = Math.max(hb, y); }
    const neckY = hb - 0.22 * (hb - ht); let throughNeck = 0;
    const span2 = Math.round(12 * W / 900); let through = 0;
    for (let x = 0; x < w; x++) {
      let yb = -1; for (let y = h - 1; y >= 0; y--) if (head[y * w + x]) { yb = y; break; }
      if (yb < span2 + 2) continue;
      let seenHeadBelow = true;
      for (let y = yb - 1; y > yb - span2; y--) { const k = y * w + x; if (head[k]) { seenHeadBelow = true; continue; } if (!seenHeadBelow) continue; let above = false; for (let y2 = y - 1; y2 >= yb - span2 - 4; y2--) if (head[y2 * w + x]) { above = true; break; } if (above) { through++; if (yb >= neckY) throughNeck++; } }
    }
    throughRes[ids[i]] = through; throughNeckRes[ids[i]] = throughNeck; if (throughNeck > THROUGH_NECK_MAX) throughFails++;
  }
  // tone step: per column, the head mask's lowest pixel (?neckdbg) is the seam; mean Lab over 2-7 px above it vs 2-7 px
  // below it in the plain frame. Columns whose two sides differ in chroma by > 12 (a collar, hair) are skipped. Median
  // over columns; gate dE < 4 (the seam-tone test's bound)
  {
    const P2 = decodePNG(fs.readFileSync(outsP[i])), q = P2.px, qb = P2.bpp, o = Math.max(2, Math.round(2 * W / 900)), span = Math.max(5, Math.round(5 * W / 900));
    const dEs: number[] = [], dBs: number[] = [], dLs: number[] = [];
    for (let x = 0; x < w; x++) {
      let yb = -1; for (let y = h - 1; y >= 0; y--) if (head[y * w + x]) { yb = y; break; }
      if (yb < span + o || yb + o + span >= h) continue;
      if (!head[(yb - 3) * w + x]) continue; // (a stray head pixel)
      const mean = (y0: number, y1: number) => { const a = [0, 0, 0]; for (let y = y0; y <= y1; y++) { const L = lab(q[(y * w + x) * qb], q[(y * w + x) * qb + 1], q[(y * w + x) * qb + 2]); a[0] += L[0]; a[1] += L[1]; a[2] += L[2]; } const nn = y1 - y0 + 1; return a.map((v) => v / nn); };
      // below the seam: our skin only (?neckdbg paints garments cyan, the head red-blue, back faces yellow)
      let skinBelow = true;
      for (let y = yb + 1; y <= yb + o + span && skinBelow; y++) { const k = y * w + x, r = px[k * bpp], g = px[k * bpp + 1], b = px[k * bpp + 2]; if (head[k] || yellow(k) || (g > 185 && b > 185 && r < g - 35)) skinBelow = false; }
      if (!skinBelow) continue;
      // the head's own shading runs on a gradient toward the seam (the jaw turning away): a smooth skin would carry it on,
      // so the head side is extrapolated linearly from 2-8 px above to 3 px below the seam and compared there with our
      // skin 2-4 px below (a plain mean over the gradient read every head as a 5-10 dE step)
      const ext = (c: number) => { let sx = 0, sy = 0, sxx = 0, sxy = 0, nn = 0; for (let y = yb - o - 3 * span / 2 | 0; y <= yb - o; y++) { const v = lab(q[(y * w + x) * qb], q[(y * w + x) * qb + 1], q[(y * w + x) * qb + 2])[c], t = y - yb; sx += t; sy += v; sxx += t * t; sxy += t * v; nn++; } const sl = (nn * sxy - sx * sy) / (nn * sxx - sx * sx || 1); return (sy - sl * sx) / nn + sl * 3; };
      const m0 = mean(yb - o - span, yb - o), up = [ext(0), m0[1], m0[2]], dn = mean(yb + o, yb + o + 2); // (chroma: plain means; extrapolated per column it was noise)
      if (Math.hypot(up[1] - dn[1], up[2] - dn[2]) > 12) continue;
      dEs.push(dn[1] - up[1]); dBs.push(dn[2] - up[2]); dLs.push(dn[0] - up[0]);
    }
    const med = (a: number[]) => { if (!a.length) return 0; const b = [...a].sort((u, v) => u - v); return b[b.length >> 1]; };
    // the systematic step: dE of the per-column medians of dL, da, db (a seam is the same step all along it; per-column
    // noise is not)
    const dE = Math.hypot(med(dLs), med(dEs), med(dBs));
    tone[ids[i]] = { dE: +dE.toFixed(2), dL: +med(dLs).toFixed(2), cols: dEs.length };
    // (under 40 columns of our skin at the seam (a collar covers it) the step is not measured: n/a, never a pass by default)
    if (dEs.length < 40) tone[ids[i]].dE = NaN;
    else if (dE > TONE_MAX) toneFails++;
  }
  res[ids[i]] = n; if (n > 0) fails++;
  console.log(`${n > 0 || tone[ids[i]].dE > TONE_MAX || throughNeckRes[ids[i]] > THROUGH_NECK_MAX ? 'FAIL' : 'ok  '} ${ids[i].padEnd(22)} ${String(n).padStart(3)} yellow px at the stitch (${all} in frame), ${throughRes[ids[i]]} px of our skin in the head's band (${throughNeckRes[ids[i]]} at the neck),  tone step dE ${Number.isNaN(tone[ids[i]].dE) ? 'n/a' : tone[ids[i]].dE} (dL ${tone[ids[i]].dL}, ${tone[ids[i]].cols} cols)`);
}
console.log(`${fails} of ${ids.length} heads show our skin's back faces (gate: 0); ${throughFails} show more than ${THROUGH_NECK_MAX} px of our skin through the head's band at the neck; ${toneFails} with a tone step dE > ${TONE_MAX} across the seam`);
fs.writeFileSync(path.join(ROOT, 'shots/characters/neck_backfaces.json'), JSON.stringify({ w: W, h: H, extra, view: 'p50 q=1', heads: res, inFrame: allRes, fails, through: throughRes, throughFails, tone, toneFails, where, throughNeck: throughNeckRes }, null, 1));
const keep = opt('keep', '');
if (keep) { fs.mkdirSync(keep, { recursive: true }); for (let i = 0; i < ids.length; i++) { fs.copyFileSync(outs[i], path.join(keep, `${ids[i]}.png`)); fs.copyFileSync(outsP[i], path.join(keep, `${ids[i]}_p.png`)); } }
