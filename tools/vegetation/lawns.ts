/**
 * Lawn mask bake (vegetation stream): every park lawn in the chunks (GroundKind.Park minus the Plaza paths and
 * buildings), rasterised at 1 m into public/vegetation/lawns.bin. The runtime uses it for the textured lawn overlay
 * (all tiers) and to keep grass tufts off the walks (High/Ultra).
 *   npx tsx tools/vegetation/lawns.ts
 * Format: u32 count, then per lawn area: f32 minX, f32 minZ, u16 w, u16 h, then w*h u8 (0 = not lawn, 255 = lawn).
 * railsides.bin: u8 per parks.json rail, bit 0 = road on the +normal side, bit 1 = road on the -normal side
 *   (normal = (-dz, dx)/L); the litter drift skips a side that is road (it would float a kerb above it).
 * walks.bin, same format: the park walks (Plaza ground inside each park's box) for the hex-paver overlay.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readChunk, GroundKind } from '../../src/shared/chunkFormat';
import { CHUNK_SIZE } from '../../src/shared/geo';

const ROOT = path.resolve(import.meta.dirname, '../..');
const dir = path.join(ROOT, 'public/data/chunks');
type Poly = { rings: Float32Array[]; minX: number; maxX: number; minZ: number; maxZ: number };
const parks: Poly[] = [], cuts: Poly[] = [], roads: Poly[] = [];
/** a polygon with holes: ring 0 outer, the rest holes (even-odd over all rings) */
const poly = (rs: Float32Array[], ox: number, oz: number): Poly => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const rings = rs.map((r) => { const ring = new Float32Array(r.length); for (let k = 0; k < r.length; k += 2) { ring[k] = r[k] + ox; ring[k + 1] = r[k + 1] + oz; } return ring; });
  const o = rings[0]; for (let k = 0; k < o.length; k += 2) { minX = Math.min(minX, o[k]); maxX = Math.max(maxX, o[k]); minZ = Math.min(minZ, o[k + 1]); maxZ = Math.max(maxZ, o[k + 1]); }
  return { rings, minX, maxX, minZ, maxZ };
};
for (const f of fs.readdirSync(dir)) {
  const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue;
  const buf = fs.readFileSync(path.join(dir, f));
  const c = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const ox = (Number(m[1]) + 0.5) * CHUNK_SIZE, oz = (Number(m[2]) + 0.5) * CHUNK_SIZE;
  for (const g of c.ground) {
    if (g.kind === GroundKind.Park) parks.push(poly(g.rings, ox, oz));
    else if (g.kind === GroundKind.Plaza) cuts.push(poly(g.rings, ox, oz));
    else if (g.kind === GroundKind.Road) roads.push(poly(g.rings, ox, oz));
  }
  for (const b of c.buildings) cuts.push({ ...poly(b.rings.slice(0, 1), ox, oz), bld: true } as Poly);
}
const inside = (p: Poly, x: number, z: number) => {
  if (x < p.minX || x > p.maxX || z < p.minZ || z > p.maxZ) return false;
  let c = false;
  for (const r of p.rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  }
  return c;
};
const parts: Buffer[] = [], wparts: Buffer[] = []; let n = 0, cells = 0, wcells = 0;
for (const p of parks) {
  if ((p.maxX - p.minX) * (p.maxZ - p.minZ) < 6) continue; // small beds too (e.g. beside the 23rd St subway wells)
  const minX = Math.floor(p.minX), minZ = Math.floor(p.minZ), w = Math.ceil(p.maxX) - minX, h = Math.ceil(p.maxZ) - minZ;
  const near = cuts.filter((q) => q.maxX >= p.minX && q.minX <= p.maxX && q.maxZ >= p.minZ && q.minZ <= p.maxZ);
  const mask = new Uint8Array(w * h), walk = new Uint8Array(w * h);
  const narrow = Math.min(p.maxX - p.minX, p.maxZ - p.minZ) < 6;
  const nearPlaza = near.filter((q) => !(q as { bld?: boolean }).bld);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = minX + i + 0.5, z = minZ + j + 0.5;
    if (inside(p, x, z) && !near.some((q) => inside(q, x, z))) { mask[j * w + i] = 255; cells++; }
    // walks: plaza in a lawn's box, but not for narrow beds (their box is mostly the sidewalk beside them, e.g. 23rd St wells)
    else if (!narrow && nearPlaza.some((q) => inside(q, x, z))) { walk[j * w + i] = 255; wcells++; }
  }
  const head = Buffer.alloc(12); head.writeFloatLE(minX, 0); head.writeFloatLE(minZ, 4); head.writeUInt16LE(w, 8); head.writeUInt16LE(h, 10);
  parts.push(head, Buffer.from(mask)); wparts.push(head, Buffer.from(walk)); n++;
}
const cnt = Buffer.alloc(4); cnt.writeUInt32LE(n, 0);
const out = Buffer.concat([cnt, ...parts]);
fs.writeFileSync(path.join(ROOT, 'public/vegetation/lawns.bin'), out);
fs.writeFileSync(path.join(ROOT, 'public/vegetation/walks.bin'), Buffer.concat([cnt, ...wparts]));
console.log(`walks.bin: ${(wcells / 1e4).toFixed(2)} ha of park walks`);
console.log(`lawns.bin: ${n} park areas, ${(cells / 1e4).toFixed(2)} ha of lawn, ${(out.length / 1024).toFixed(0)} KiB`);

// rail sides: which side of each fence run is road (sampled 0.4 m out at three points along the run)
const rails: number[][] = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/parks.json'), 'utf8')).rails ?? [];
const side = new Uint8Array(rails.length); let nr = 0;
rails.forEach(([ax, az, bx, bz], k) => {
  const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) return;
  const nx = -(bz - az) / L, nz = (bx - ax) / L;
  for (const [bit, sg] of [[1, 1], [2, -1]]) {
    if ([0.2, 0.5, 0.8].some((t) => { const x = ax + (bx - ax) * t + nx * 0.4 * sg, z = az + (bz - az) * t + nz * 0.4 * sg; return roads.some((q) => inside(q, x, z)); })) { side[k] |= bit; nr++; }
  }
});
fs.writeFileSync(path.join(ROOT, 'public/vegetation/railsides.bin'), side);
console.log(`railsides.bin: ${rails.length} rails, ${nr} sides on a road`);
