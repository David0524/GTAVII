/**
 * Bake the ground cut-outs (ENGINE_REQUESTS 12): every place where a hero room's open air crosses street level, so that the
 * street, the pavement or the flat panel under a floor would lie across it. Two sources:
 *   - sidewalk openings a room publishes itself (BuiltInterior.below: the Penn Station 7th Ave stair, kind subway_stair);
 *   - openings inside buildings (stairs, ramps, sunken and raked floors, kind interior), found from the built geometry.
 * Writes public/data/interiors/below.json, one file for the whole map, world x/z, every poly convex:
 *   { cutouts: [{ interior, kind, poly: [[x, z], ...], open?: [[x, z] x4], y }] }   (y: world height of the opening's rim)
 * Run after buildIndex.ts (it calls this at the end).   npx tsx tools/interiors/bakeBelow.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import type { BuiltInterior } from '../../src/interiors/spec';
import { readChunk } from '../../src/shared/chunkFormat';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DATA = path.join(ROOT, 'public/data');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(DATA, 'interiors/index.json'), 'utf8')) as WireIndex, () => undefined);
const cutouts: { interior: string; kind: string; poly: [number, number][]; open?: [number, number][]; y: number }[] = [];
const G = 0.1, EDGE = 0.04;   // sample spacing; a floor this far below street level needs an opening (m)
/**
 * Local rectangles [x0, z0, x1, z1] where, going down from just above street level (y = 0), the first surface met is a floor
 * more than EDGE down. A floor at street level, or the top side of an underground ceiling, means the ground can stay.
 */
function openings(B: BuiltInterior, skip: [number, number, number, number][]): [number, number, number, number][] {
  const cells = B.cells.filter((c) => !c.variant && c.box[1] < -0.12 && c.box[4] > 0.12 && !skip.some((s) => c.box[0] < s[2] + 3 && c.box[3] > s[0] - 3 && c.box[2] < s[3] + 3 && c.box[5] > s[1] - 3));
  if (!cells.length) return [];
  const X0 = Math.min(...cells.map((c) => c.box[0])) - 0.5, Z0 = Math.min(...cells.map((c) => c.box[2])) - 0.5, W = Math.ceil((Math.max(...cells.map((c) => c.box[3])) + 0.5 - X0) / G), D = Math.ceil((Math.max(...cells.map((c) => c.box[5])) + 0.5 - Z0) / G);
  const top = new Float32Array(W * D).fill(-1e9), up = new Uint8Array(W * D);
  for (const c of B.cells) { if (c.variant) continue;
    const { position: p, index: ix } = c.opaque;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, d] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], ax = p[a], ay = p[a + 1], az = p[a + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], dx = p[d], dy = p[d + 1], dz = p[d + 2];
      if (Math.min(ay, by, dy) > 0.03) continue;
      const area = (bz - az) * (dx - ax) - (bx - ax) * (dz - az); if (Math.abs(area) < 1e-7) continue;   // > 0: faces up
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, dx) - X0) / G - 0.5)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, dx) - X0) / G - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(az, bz, dz) - Z0) / G - 0.5)), j1 = Math.min(D - 1, Math.floor((Math.max(az, bz, dz) - Z0) / G - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X0 + (i + 0.5) * G, z = Z0 + (j + 0.5) * G, u = ((z - az) * (dx - ax) - (x - ax) * (dz - az)) / area, v = ((bz - az) * (x - ax) - (bx - ax) * (z - az)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = ay + u * (by - ay) + v * (dy - ay), k = j * W + i; if (y > 0.03) continue;
        if (y > top[k] + 1e-4 || (y > top[k] - 1e-4 && area > 0)) { top[k] = y; up[k] = area > 0 ? 1 : 0; }
      }
    }
  }
  let m = new Uint8Array(W * D); for (let k = 0; k < m.length; k++) m[k] = up[k] && top[k] < -EDGE && top[k] > -30 ? 1 : 0;
  const inside = new Uint8Array(W * D);   // only under a cell that reaches through street level (a lamp's top above an underground ceiling is no opening)
  for (const c of cells) for (let j = Math.max(0, Math.floor((c.box[2] - 0.1 - Z0) / G)); j < Math.min(D, (c.box[5] + 0.1 - Z0) / G); j++) for (let i = Math.max(0, Math.floor((c.box[0] - 0.1 - X0) / G)); i < Math.min(W, (c.box[3] + 0.1 - X0) / G); i++) inside[j * W + i] = 1;
  for (let k = 0; k < m.length; k++) m[k] &= inside[k];
  // a gap beside a stair with nothing under it opens too, up to 40 cm out
  for (let n = 0; n < 4; n++) { const o = m.slice(); for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!o[k] && inside[k] && top[k] < -1e8 && (o[k - 1] || o[k + 1] || o[k - W] || o[k + W])) m[k] = 1; } }
  // close pinholes (a rail post, a sign's underside), then cover with rectangles
  const morph = (src: Uint8Array, want: 0 | 1) => { const o = src.slice(); for (let j = 1; j < D - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (src[k] !== want && (src[k - 1] === want || src[k + 1] === want || src[k - W] === want || src[k + W] === want)) o[k] = want; } return o; };
  m = morph(morph(morph(morph(m, 1), 1), 0), 0);
  const seen = new Uint8Array(W * D);   // a patch under 1 m² is a lamp or a frame seen from above, not an opening
  for (let k0 = 0; k0 < m.length; k0++) { if (!m[k0] || seen[k0]) continue; const comp = [k0]; seen[k0] = 1; for (let q = 0; q < comp.length; q++) for (const d of [-1, 1, -W, W]) { const k = comp[q] + d; if (m[k] && !seen[k]) { seen[k] = 1; comp.push(k); } } if (comp.length * G * G < 1) for (const k of comp) m[k] = 0; }
  const out: [number, number, number, number][] = [];
  for (let n = 0; n < 400; n++) {   // the largest rectangle left, each time
    let best = 0, r = [0, 0, 0, 0]; const h = new Int32Array(W);
    for (let j = 0; j < D; j++) { for (let i = 0; i < W; i++) h[i] = m[j * W + i] ? h[i] + 1 : 0;
      const st: number[] = []; for (let i = 0; i <= W; i++) { const cur = i < W ? h[i] : 0; while (st.length && h[st[st.length - 1]] >= cur) { const hh = h[st.pop()!], l = st.length ? st[st.length - 1] + 1 : 0; if (hh * (i - l) > best) { best = hh * (i - l); r = [l, j - hh + 1, i, j + 1]; } } st.push(i); } }
    if (best * G * G < 0.12) break;
    for (let j = r[1]; j < r[3]; j++) m.fill(0, j * W + r[0], j * W + r[2]);
    out.push([X0 + r[0] * G - 0.02, Z0 + r[1] * G - 0.02, X0 + r[2] * G + 0.02, Z0 + r[3] * G + 0.02]);
  }
  return out;
}
for (const b of idx.buildings) for (const u of b.units) {
  if (u.kind !== 'hero') continue;
  const buf = fs.readFileSync(path.join(DATA, `chunks/${b.i}_${b.j}.bin`));
  const rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((x) => x.id === b.id);
  const ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
  const r = buildInterior({ unit: u, building: b, quality: 'low', ring, street: '' });
  const W = (x: number, z: number): [number, number] => [+(u.ox + u.ux * x + u.nx * z).toFixed(2), +(u.oz + u.uz * x + u.nz * z).toFixed(2)];
  const own = (r.below ?? []).map((c): [number, number, number, number] => [Math.min(...c.poly.map((p) => p[0])), Math.min(...c.poly.map((p) => p[1])), Math.max(...c.poly.map((p) => p[0])), Math.max(...c.poly.map((p) => p[1]))]);
  for (const c of r.below ?? []) {
    const o = c.open ? [W(c.open[0], c.open[1]), W(c.open[2], c.open[1]), W(c.open[2], c.open[3]), W(c.open[0], c.open[3])] : undefined;
    cutouts.push({ interior: u.id, kind: c.kind, poly: c.poly.map(([x, z]) => W(x, z)), ...(o ? { open: o } : {}), y: +(u.y + c.y).toFixed(3) });
  }
  const holes = openings(r, own); if (process.argv.includes('--list') && holes.length) console.log(u.id, holes.map((h) => h.map((v) => +v.toFixed(1)).join(',')).join('  '));
  for (const [x0, z0, x1, z1] of holes) cutouts.push({ interior: u.id, kind: 'interior', poly: [W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)], y: +u.y.toFixed(3) });
}
fs.rmSync(path.join(DATA, 'interiors/below'), { recursive: true, force: true });
fs.writeFileSync(path.join(DATA, 'interiors/below.json'), JSON.stringify({ cutouts }));
const n = new Map<string, number>(); for (const c of cutouts) n.set(c.interior, (n.get(c.interior) ?? 0) + 1);
console.log(`below: ${cutouts.length} cut-outs`, Object.fromEntries(n));
