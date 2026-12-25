/**
 * Bakes only the surroundings of a changed building again and blends them into the block's light:
 *   npx tsx tools/gi/patch.mts --block herald --box -330,-270,-930,-880 [--margin 48] [--fade 12]
 * --box: x0,x1,z0,z1 of what changed (old and new outline together). bake.mts traces that box plus --margin; across the last --fade metres
 * the new light fades into the old. The old light comes from the raw bake if it is still here (tools/gi/out), else out of the shipped file,
 * which costs one more rounding. Farther than the margin nothing changes: a tall building's shadow reaches farther (docs/GI_STREAMING.md).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { inflateRawSync } from 'node:zlib';
import { encodeBoth, type RawBake } from './encode.mts';
import { decodeChannel } from '../../src/render/gi/codec';
import { fromDiff, fromS8, LAYER_BYTES, lum, probeCount, QUANT, quantOf, readHeader, SKY_BYTES, unpackGround, type GiHeader } from '../../src/render/gi/format';

const ROOT = path.resolve(import.meta.dirname, '../..');
/** a shipped file back as a raw bake */
export function unbake(file: ArrayBuffer): { h: GiHeader; r: RawBake } {
  const { header: h, body } = readHeader(file); let o = 0; const parts = h.sections!.map((n) => new Uint8Array(inflateRawSync(body.subarray(o, (o += n)))));
  const N = h.grids.reduce((s, g) => s + probeCount(g), 0), nl = h.layers.length, Z = nl * 3, M = (nl + 1) * 2, r: RawBake = { sky: new Float32Array(N * 4), a: new Float32Array(N * Z), b: new Float32Array(N * Z), c: new Float32Array(N * M), seen: new Uint8Array(N), ground: unpackGround(parts[0]) };
  let at = 1, base = 0;
  for (const g of h.grids) {
    const n = probeCount(g), mb = Math.ceil(n / 8), first = parts[at++]; for (let p = 0; p < n; p++) r.seen[base + p] = (first[p >> 3] >> (p & 7)) & 1;
    const take = (b: Uint8Array, from: number, st: number, q: number[]) => { const u = new Uint8Array(n * st); q.forEach((s, c) => { from = decodeChannel(g.dims, b, from, s, u, st, c); }); return u; };
    const sky = take(first, mb, SKY_BYTES, QUANT.sky);
    for (let p = 0; p < n; p++) if (r.seen[base + p]) { const s = p * SKY_BYTES, v = sky[s] / 255, q = base + p; r.sky[q * 4] = v; for (let e = 0; e < 3; e++) r.sky[q * 4 + 1 + e] = v * fromS8(sky[s + 1 + e]); for (let e = 0; e < 2; e++) r.c[q * M + e] = v * fromS8(sky[s + 4 + e]); }
    h.layers.forEach((l, i) => {
      const u = fromDiff(take(parts[at++], 0, LAYER_BYTES, quantOf(l)));
      for (let p = 0; p < n; p++) if (r.seen[base + p]) { const s = p * LAYER_BYTES, q = base + p, a = [0, 1, 2].map((c) => (u[s + c] / 255) ** 2 * l.peak), y = lum(a[0], a[1], a[2]) + 0.015 * l.peak; for (let e = 0; e < 3; e++) { r.a[q * Z + i * 3 + e] = a[e]; r.b[q * Z + i * 3 + e] = y * fromS8(u[s + 3 + e]); } for (let e = 0; e < 2; e++) r.c[q * M + 2 + i * 2 + e] = y * fromS8(u[s + 6 + e]); }
    });
    base += n;
  }
  return { h, r };
}
export function readRaw(raw: string): { h: GiHeader; r: RawBake } {
  const u = (n: string) => new Uint8Array(fs.readFileSync(`${raw}.${n}`)), f = (n: string) => { const b = u(n); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
  return { h: JSON.parse(fs.readFileSync(`${raw}.json`, 'utf8')) as GiHeader, r: { sky: f('sky'), a: f('a'), b: f('b'), c: f('c'), seen: u('valid'), ground: u('ground') } };
}
/** writes the small bake `n` into the big one `o`, fading over `fade` metres at its edges (not where an edge is the block's own); both stand on one lattice */
export function splice(oh: GiHeader, o: RawBake, nh: GiHeader, n: RawBake, fade: number): number {
  const sizes = [[o.sky, n.sky, 4], [o.a, n.a, oh.layers.length * 3], [o.b, n.b, oh.layers.length * 3], [o.c, n.c, (oh.layers.length + 1) * 2]] as [Float32Array, Float32Array, number][]; let bo = 0, bn = 0, put = 0;
  oh.grids.forEach((G, v) => {
    const g = nh.grids[v], off = [0, 1, 2].map((e) => Math.round((g.origin[e] - G.origin[e]) / G.cell[e])); if (g.cell.some((c, e) => c !== G.cell[e]) || off[1] !== 0 || g.dims[1] !== G.dims[1]) throw new Error('the two bakes stand on different lattices');
    for (let k = 0; k < g.dims[2]; k++) for (let i = 0; i < g.dims[0]; i++) {
      const I = i + off[0], K = k + off[2]; if (I < 0 || K < 0 || I >= G.dims[0] || K >= G.dims[2]) continue;
      const edge = (at: number, len: number, a: number, L: number, c: number) => Math.min(off[a] <= 0 ? 1e9 : (at + 0.5) * c, off[a] + len >= L ? 1e9 : (len - at - 0.5) * c), d = Math.min(edge(i, g.dims[0], 0, G.dims[0], g.cell[0]), edge(k, g.dims[2], 2, G.dims[2], g.cell[2])), w = Math.min(1, d / fade);
      if (v === 0 && w >= 0.5) o.ground[K * G.dims[0] + I] = n.ground[k * g.dims[0] + i];
      for (let j = 0; j < g.dims[1]; j++) {
        const p = bn + (k * g.dims[1] + j) * g.dims[0] + i, P = bo + (K * G.dims[1] + j) * G.dims[0] + I, a = o.seen[P], b = n.seen[p], t = a && b ? w : w >= 0.5 ? 1 : 0; if (!t) continue; put++;
        for (const [x, y, s] of sizes) for (let e = 0; e < s; e++) x[P * s + e] += (y[p * s + e] - x[P * s + e]) * t;
        if (t === 1) o.seen[P] = b;
      }
    }
    bo += probeCount(G); bn += probeCount(g);
  });
  return put;
}
if (process.argv[1]?.endsWith('patch.mts')) {
  const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; }, block = arg('block', ''), m = Number(arg('margin', '48')), t0 = performance.now();
  const B = (JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'blocks.json'), 'utf8')) as Record<string, { box: number[] }>)[block]?.box, q = arg('box', '').split(',').map(Number); if (!B || q.length !== 4 || q.some(Number.isNaN)) throw new Error('needs --block and --box x0,x1,z0,z1');
  const down = (v: number) => Math.floor(v / 4) * 4, up = (v: number) => Math.ceil(v / 4) * 4, R = [Math.max(B[0], down(q[0] - m)), Math.min(B[1], up(q[1] + m)), Math.max(B[2], down(q[2] - m)), Math.min(B[3], up(q[3] + m))]; if (R[0] >= R[1] || R[2] >= R[3]) throw new Error('the box lies outside the block');
  const raw = path.join(ROOT, 'tools/gi/out', block), out = path.resolve(ROOT, arg('out', `public/data/gi/${block}.bin`)), part = `${raw}.patch`, tmp = path.join(ROOT, 'tools/gi/out/patch');
  console.log(`patch ${R.join(', ')}: ${(((R[1] - R[0]) * (R[3] - R[2])) / ((B[1] - B[0]) * (B[3] - B[2])) * 100).toFixed(0)}% of the block`);
  execFileSync('npx', ['tsx', path.join(import.meta.dirname, 'bake.mts'), '--block', block, '--region', R.join(','), '--raw', part, '--out', path.join(tmp, `${block}.bin`)], { cwd: ROOT, stdio: 'inherit' });
  const old = fs.existsSync(`${raw}.json`) ? readRaw(raw) : (() => { const b = fs.readFileSync(out); return unbake(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); })(), now = readRaw(part);
  const n = splice(old.h, old.r, now.h, now.r, Number(arg('fade', '12'))); old.h.layers.forEach((l, i) => { l.peak = Math.max(l.peak, now.h.layers[i].peak); });
  encodeBoth({ ...old.h, sections: undefined }, old.r, out, console.log);
  if (fs.existsSync(`${raw}.json`)) { fs.writeFileSync(`${raw}.json`, JSON.stringify(old.h)); for (const [k, d] of [['sky', old.r.sky], ['a', old.r.a], ['b', old.r.b], ['c', old.r.c], ['valid', old.r.seen], ['ground', old.r.ground]] as [string, Float32Array | Uint8Array][]) fs.writeFileSync(`${raw}.${k}`, new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); }
  console.log(`${n} probes replaced, ${((performance.now() - t0) / 1000).toFixed(0)} s in all`);
}
