/**
 * Encodes a raw bake into the shipped file and checks what the coding lost. bake.mts calls it; on its own it re-encodes
 * the last raw bake (for tuning format.ts QUANT without tracing again):
 *   npx tsx tools/gi/encode.mts [--raw tools/gi/out/madison] [--out public/data/gi/madison.bin]
 */
import fs from 'node:fs';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { decodeChannel, encodeChannel } from '../../src/render/gi/codec';
import { packGround, encodeLayer, fromDiff, GI_MAGIC, toDiff, encodeSky, fromS8, LAYER_BYTES, packBits, packFile, probeCount, QUANT, quantOf, SKY_BYTES, type GiHeader } from '../../src/render/gi/format';

export interface RawBake { sky: Float32Array; a: Float32Array; b: Float32Array; seen: Uint8Array; /** height codes under the (fine) street columns */ ground: Uint8Array }
export function encodeFile(h: GiHeader, r: RawBake, out: string, log: (s: string) => void) {
  const Z = h.layers.length * 3, parts: Uint8Array[][] = [[packGround(r.ground)]], size: Record<string, number> = {}; let base = 0;
  const err: Record<string, { s: number; n: number; m: number }> = {};
  for (const g of h.grids) {
    const n = probeCount(g), rec: [string, number, Uint8Array, number[]][] = [], sky = new Uint8Array(n * SKY_BYTES);
    for (let p = 0; p < n; p++) { const q = (base + p) * 4; encodeSky(r.sky[q], r.sky[q + 1], r.sky[q + 2], r.sky[q + 3], sky, p * SKY_BYTES); }
    rec.push(['sky', SKY_BYTES, sky, QUANT.sky]);
    h.layers.forEach((l, i) => { const u = new Uint8Array(n * LAYER_BYTES); for (let p = 0; p < n; p++) { const q = (base + p) * Z + i * 3; encodeLayer(r.a, q, r.b, q, l.peak, u, p * LAYER_BYTES); } rec.push([l.name, LAYER_BYTES, toDiff(u), quantOf(l)]); });
    const bits = packBits(r.seen.subarray(base, base + n));
    for (const [name, st, u, Q] of rec) {
      const sec: Uint8Array[] = name === 'sky' ? [bits] : []; parts.push(sec);
      const back = new Uint8Array(u.length);
      Q.forEach((s, c) => { const e = encodeChannel(g.dims, (p) => (r.seen[base + p] ? u[p * st + c] : NaN), s); sec.push(e); size[name] = (size[name] ?? 0) + deflateRawSync(e).length; decodeChannel(g.dims, e, 0, s, back, st, c); });
      if (st === LAYER_BYTES) { fromDiff(u); fromDiff(back); }
      // error of E on an up-facing surface, as a share of an open sky's 1 (sky) or of the layer's peak
      const E = (x: Uint8Array, p: number) => { const o = p * st, a = st === 4 ? x[o] / 255 : (x[o + 1] / 255) ** 2; return a * Math.max(0, 1 + fromS8(x[o + (st === 4 ? 2 : 4)])); }, k = (err[name] ??= { s: 0, n: 0, m: 0 });
      for (let p = 0; p < n; p++) if (r.seen[base + p]) { const d = Math.abs(E(u, p) - E(back, p)); k.s += d * d; k.n++; k.m = Math.max(k.m, d); }
    }
    base += n;
  }
  const packed = parts.map((p) => deflateRawSync(Buffer.concat(p), { level: 9 })), file = packFile({ ...h, magic: GI_MAGIC, sections: packed.map((p) => p.length) }, Buffer.concat(packed)); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, file);
  log(`${path.basename(out)}: ${(file.length / 1048576).toFixed(2)} MB`);
  console.log('  KB:', JSON.stringify(Object.fromEntries(Object.entries(size).map(([k, v]) => [k, Math.round(v / 1024)]))), '\n  rms / worst error, %:', JSON.stringify(Object.fromEntries(Object.entries(err).map(([k, v]) => [k, `${(Math.sqrt(v.s / v.n) * 100).toFixed(2)} / ${(v.m * 100).toFixed(0)}`]))));
}
/**
 * Takes the tracing noise out before coding: every open probe becomes the mean of its open neighbours (27, near ones counting more), each counted by how
 * alike its light is, so shadow edges and lamp pools stay. Noise is what does not compress: see docs/GI_STREAMING.md for what it saves. `tol`: likeness, as a
 * share of the local light plus a hundredth of the layer's peak.
 */
export function denoise(h: GiHeader, r: RawBake, tol: number): RawBake {
  if (!(tol > 0)) return r; const L = h.layers.length, Z = L * 3, a = r.a.slice(), b = r.b.slice(), sky = r.sky.slice(); let base = 0;
  for (const g of h.grids) {
    const [nx, ny, nz] = g.dims, w = [1, 0.5, 0.25, 0.125];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = base + (k * ny + j) * nx + i; if (!r.seen[p]) continue; const nb: number[] = [], nw: number[] = [];
      for (let dk = -1; dk <= 1; dk++) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const I = i + di, J = j + dj, K = k + dk; if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz) continue; const q = base + (K * ny + J) * nx + I; if (r.seen[q]) { nb.push(q); nw.push(w[Math.abs(di) + Math.abs(dj) + Math.abs(dk)]); } }
      for (let l = -1; l < L; l++) {
        const s = l < 0 ? r.sky : r.a, st = l < 0 ? 4 : Z, o = l < 0 ? 0 : l * 3, pk = l < 0 ? 1 : h.layers[l].peak, at = (q: number) => (l < 0 ? s[q * st] : s[q * st + o + 1]), v = at(p), sd = tol * (Math.abs(v) + 0.01 * pk); let W = 0; const A = [0, 0, 0, 0], B = [0, 0, 0];
        for (let n = 0; n < nb.length; n++) { const q = nb[n], d = (at(q) - v) / sd, f = nw[n] * Math.exp(-0.5 * d * d); if (f < 1e-3) continue; W += f; for (let e = 0; e < (l < 0 ? 4 : 3); e++) A[e] += f * s[q * st + o + e]; if (l >= 0) for (let e = 0; e < 3; e++) B[e] += f * r.b[q * Z + o + e]; }
        if (l < 0) for (let e = 0; e < 4; e++) sky[p * 4 + e] = A[e] / W; else for (let e = 0; e < 3; e++) { a[p * Z + o + e] = A[e] / W; b[p * Z + o + e] = B[e] / W; }
      }
    }
    base += probeCount(g);
  }
  return { ...r, sky, a, b };
}
/** The boot file: the same light averaged over blocks of open probes (street 4 × 2 × 4, above 2 × 2 × 2), for the first seconds. */
export function coarsen(h: GiHeader, r: RawBake): { h: GiHeader; r: RawBake } {
  const Z = h.layers.length * 3, F = [[4, 2, 4], [2, 2, 2]], grids = h.grids.map((g, v) => ({ origin: g.origin.map((o, e) => o + ((F[v][e] - 1) / 2) * g.cell[e]), cell: g.cell.map((c, e) => c * F[v][e]), dims: g.dims.map((d, e) => Math.ceil(d / F[v][e])) }) as typeof g);
  const N = grids.reduce((s, g) => s + probeCount(g), 0), o: RawBake = { sky: new Float32Array(N * 4), a: new Float32Array(N * Z), b: new Float32Array(N * Z), seen: new Uint8Array(N), ground: r.ground }; let bf = 0, bc = 0;
  h.grids.forEach((g, v) => {
    const c = grids[v], cnt = new Uint16Array(probeCount(c)), [nx, ny, nz] = g.dims;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = bf + (k * ny + j) * nx + i; if (!r.seen[p]) continue; const l = (Math.floor(k / F[v][2]) * c.dims[1] + Math.floor(j / F[v][1])) * c.dims[0] + Math.floor(i / F[v][0]), q = bc + l; cnt[l]++;
      for (let e = 0; e < 4; e++) o.sky[q * 4 + e] += r.sky[p * 4 + e]; for (let e = 0; e < Z; e++) { o.a[q * Z + e] += r.a[p * Z + e]; o.b[q * Z + e] += r.b[p * Z + e]; }
    }
    cnt.forEach((n, l) => { if (!n) return; const q = bc + l; o.seen[q] = 1; for (let e = 0; e < 4; e++) o.sky[q * 4 + e] /= n; for (let e = 0; e < Z; e++) { o.a[q * Z + e] /= n; o.b[q * Z + e] /= n; } });
    bf += probeCount(g); bc += probeCount(c);
  });
  return { h: { ...h, grids, fine: h.grids }, r: o };
}
/** the full file and the boot file beside it (x.bin, x.low.bin) */
export function encodeBoth(h: GiHeader, raw: RawBake, out: string, log: (s: string) => void, tol = 0) { const r = denoise(h, raw, tol); encodeFile(h, r, out, log); const c = coarsen(h, r); encodeFile(c.h, c.r, out.replace(/\.bin$/, '.low.bin'), log); list(h, out); }
/** enters the block in blocks.json beside its files: the game reads which blocks there are, and where */
function list(h: GiHeader, out: string) {
  const f = path.join(path.dirname(out), 'blocks.json'), id = path.basename(out, '.bin'), g = h.grids[0], e = (k: number, end: number) => g.origin[k] - g.cell[k] / 2 + end * g.dims[k] * g.cell[k];
  const all = (fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as { blocks: { id: string; box: number[] }[] }).blocks : []).filter((b) => b.id !== id);
  fs.writeFileSync(f, JSON.stringify({ blocks: [...all, { id, box: [e(0, 0), e(2, 0), e(0, 1), e(2, 1)] }].sort((a, b) => a.id.localeCompare(b.id)) }) + '\n');
}
if (process.argv[1]?.endsWith('encode.mts')) {
  const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; }, raw = path.resolve(arg('raw', 'tools/gi/out/madison'));
  const f = (n: string) => { const b = fs.readFileSync(`${raw}.${n}`); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
  encodeBoth(JSON.parse(fs.readFileSync(`${raw}.json`, 'utf8')), { sky: f('sky'), a: f('a'), b: f('b'), seen: fs.readFileSync(`${raw}.valid`), ground: fs.readFileSync(`${raw}.ground`) }, path.resolve(arg('out', 'public/data/gi/madison.bin')), console.log, Number(arg('denoise', '0')));
}
