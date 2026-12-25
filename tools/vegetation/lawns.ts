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

const ROOT = process.env.VEG_ROOT ?? path.resolve(import.meta.dirname, '../..'); // VEG_ROOT: another checkout's public/ to read and write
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
  // (outlines 3 m high are monuments and fountains the city does not build: Bryant Park's fountain left a bare green hole in the paving)
  // nothing in Bryant Park cuts either: its restaurant and kiosks came about 1990, and three blocks there are errors in the map data; all are
  // taken out by exteriors 4 (docs/exteriors/north_massing.json), so the ground under them is bed and path
  const bryant = (r: Float32Array) => { let x = 0, z = 0; for (let k = 0; k < r.length; k += 2) { x += r[k]; z += r[k + 1]; } x = x / (r.length / 2) + ox; z = z / (r.length / 2) + oz; return x > -310 && x < -148 && z > -1502 && z < -1434; };
  for (const b of c.buildings) if (b.height > 3 && !bryant(b.rings[0])) cuts.push({ ...poly(b.rings.slice(0, 1), ox, oz), bld: true } as Poly);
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
// path ground between the lawns' boxes: small pockets of plaza hemmed in by walks and lawns were left as bare engine ground,
// straight-edged pale strips across the paving (2026-12-23). Open plazas and forecourts stay as they are
const cover = new Map<string, 1 | 2>(), key = (x: number, z: number) => `${x},${z}`;
for (const [list, v] of [[parts, 1], [wparts, 2]] as const) for (let k = 0; k < list.length; k += 2) {
  const hd = list[k], m = list[k + 1], x0 = hd.readFloatLE(0), z0 = hd.readFloatLE(4), w = hd.readUInt16LE(8), h = hd.readUInt16LE(10);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j * w + i]) cover.set(key(x0 + i, z0 + j), v);
}
const plazas = cuts.filter((q) => !(q as { bld?: boolean }).bld), blds = cuts.filter((q) => (q as { bld?: boolean }).bld), done = new Set<string>(); let extra = 0, xcells = 0;
const bare = (x: number, z: number) => !cover.has(key(x, z)) && plazas.some((q) => inside(q, x + 0.5, z + 0.5)) && !blds.some((q) => inside(q, x + 0.5, z + 0.5)) && !parks.some((q) => inside(q, x + 0.5, z + 0.5) && (q.maxX - q.minX) * (q.maxZ - q.minZ) < 6);
for (const k0 of [...cover.keys()]) {
  if (cover.get(k0) !== 2) continue;
  const [kx, kz] = k0.split(',').map(Number);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const sx = kx + dx, sz = kz + dz; if (cover.has(key(sx, sz)) || done.has(key(sx, sz)) || !bare(sx, sz)) continue;
    const cells2: [number, number][] = [], q: [number, number][] = [[sx, sz]]; done.add(key(sx, sz)); let hem = 0, open = 0;
    while (q.length) {
      const [x, z] = q.pop()!; cells2.push([x, z]);
      for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ex, nz = z + ez, nk = key(nx, nz);
        if (cover.has(nk)) hem++; else if (done.has(nk)) continue; else if (cells2.length < 600 && bare(nx, nz)) { done.add(nk); q.push([nx, nz]); } else open++;
      }
    }
    if (cells2.length >= 600 || hem < (hem + open) * 0.75) continue;
    const xs = cells2.map((c) => c[0]), zs = cells2.map((c) => c[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0 + 1, h = Math.max(...zs) - z0 + 1, m = Buffer.alloc(w * h);
    for (const [x, z] of cells2) m[(z - z0) * w + x - x0] = 255;
    const head = Buffer.alloc(12); head.writeFloatLE(x0, 0); head.writeFloatLE(z0, 4); head.writeUInt16LE(w, 8); head.writeUInt16LE(h, 10);
    parts.push(head, Buffer.alloc(w * h)); wparts.push(head, m); n++; extra++; xcells += cells2.length;
  }
}
console.log(`pockets between the boxes: ${extra}, ${xcells} m2`);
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
