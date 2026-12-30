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
import { PENN } from '../../src/vegetation/penn';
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
/** the towers' doors at Penn South (exteriors 7) */
const DOORS: [number, number][] = [[-955.3, -107.6], [-909.9, -379.2], [-921.4, -419.8], [-916.1, -253.2], [-919.5, -214], [-1054.1, -175.7], [-1116.7, -48.1], [-1112.1, -286.6]];
const atDoor = (x: number, z: number) => DOORS.some(([a, b]) => Math.hypot(a - x, b - z) < 4.5);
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
    if (atDoor(x, z) && inside(p, x, z) && !near.some((q) => inside(q, x, z))) { walk[j * w + i] = 255; wcells++; } // paved to the door
    else if (inside(p, x, z) && !near.some((q) => inside(q, x, z))) { mask[j * w + i] = 255; cells++; }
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
// ---- Penn South (W 23rd to W 29th, Eighth to Ninth): the map has only slabs round the towers, where lawns and trees belong (exteriors 7's
// photographs of the 1980s; "simple landscaping", SAH Archipedia; opened 1962). Lawn wherever there is sidewalk ground clear of curbs,
// walls and doors, cut by paths 3 m wide: from every door to the nearest street and to the walk down the middle. The plan is ours
{
  const W = PENN.x1 - PENN.x0, H = PENN.z1 - PENN.z0, road = new Uint8Array(W * H), bld = new Uint8Array(W * H), other = new Uint8Array(W * H), way = new Uint8Array(W * H), G = blds.filter((q) => q.maxX > PENN.x0 && q.minX < PENN.x1 && q.maxZ > PENN.z0 && q.minZ < PENN.z1), R = roads.filter((q) => q.maxX > PENN.x0 && q.minX < PENN.x1 && q.maxZ > PENN.z0 && q.minZ < PENN.z1), O = [...parks, ...plazas].filter((q) => q.maxX > PENN.x0 && q.minX < PENN.x1 && q.maxZ > PENN.z0 && q.minZ < PENN.z1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = PENN.x0 + i + 0.5, z = PENN.z0 + j + 0.5, k = j * W + i; road[k] = R.some((q) => inside(q, x, z)) ? 1 : 0; bld[k] = G.some((q) => inside(q, x, z)) ? 1 : 0; other[k] = O.some((q) => inside(q, x, z)) ? 1 : 0; }
  /** distance (m) to the nearest marked cell, up to 30 */
  const dist = (m: Uint8Array) => { const d = new Float32Array(W * H).fill(30); for (let k = 0; k < d.length; k++) if (m[k]) d[k] = 0; const at = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= H ? 30 : d[j * W + i]); for (const dir of [1, -1]) for (let a = 0; a < H; a++) for (let b = 0; b < W; b++) { const j = dir > 0 ? a : H - 1 - a, i = dir > 0 ? b : W - 1 - b, k = j * W + i; d[k] = Math.min(d[k], at(i - dir, j) + 1, at(i, j - dir) + 1, at(i - dir, j - dir) + 1.414, at(i + dir, j - dir) + 1.414); } return d; };
  const dr = dist(road), db = dist(bld);
  const line: [number, number][] = []; // the walks' middle lines, for a smooth edge
  const walkTo = (x0: number, z0: number, x1: number, z1: number, bend: number) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; for (let t = 0; t <= L; t += 0.4) { const q = Math.sin((t / L) * Math.PI) * bend, x = x0 + ((x1 - x0) * t) / L + nx * q, z = z0 + ((z1 - z0) * t) / L + nz * q; line.push([x, z]); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) < 1.9) { const a = Math.floor(x - PENN.x0) + i, b = Math.floor(z - PENN.z0) + j; if (a >= 0 && b >= 0 && a < W && b < H) way[b * W + a] = 1; } } };
  const mid = -1016;
  for (const [a, b] of [[-440, -286], [-262, -204], [-184, -44]]) walkTo(mid, a, mid, b, 7);
  DOORS.forEach(([x, z], n) => { // the nearest street, by the shortest straight line that crosses no wall
    let best: [number, number, number] | null = null; for (let w = 0; w < 6.283; w += 0.1) for (let d = 4; d < 90; d++) { const a = Math.floor(x + Math.cos(w) * d - PENN.x0), b = Math.floor(z + Math.sin(w) * d - PENN.z0); if (a < 0 || b < 0 || a >= W || b >= H || (d > 5 && db[b * W + a] < 1)) break; if (road[b * W + a]) { if (!best || d < best[0]) best = [d, a + PENN.x0, b + PENN.z0]; break; } }
    if (best) walkTo(x, z, best[1], best[2], 0); walkTo(x, z, mid, Math.max(PENN.z0 + 6, Math.min(PENN.z1 - 6, z + (n % 2 ? 26 : -22))), n % 2 ? 6 : -6);
  });
  const dp = dist(way), lawn = new Uint8Array(W * H); let m2 = 0;
  for (let k = 0; k < lawn.length; k++) { const x = PENN.x0 + (k % W) + 0.5, z = PENN.z0 + Math.floor(k / W) + 0.5; if (!road[k] && !bld[k] && !other[k] && dr[k] > 5.2 && db[k] > 2.6 && dp[k] > 0.5 && DOORS.every(([a, b]) => Math.hypot(a - x, b - z) > 4.5)) lawn[k] = 255; }
  // no slivers: a bed is at least 4 m across
  const hole = new Uint8Array(W * H); for (let k = 0; k < hole.length; k++) hole[k] = lawn[k] ? 0 : 1; const din = dist(hole), core = new Uint8Array(W * H); for (let k = 0; k < core.length; k++) core[k] = din[k] > 2 ? 1 : 0; const dc = dist(core); for (let k = 0; k < lawn.length; k++) { if (dc[k] > 2.6) lawn[k] = 0; if (lawn[k]) m2++; }
  // the edge along a walk follows its curve, not the 1 m cells: how far each cell's middle lies outside the walk
  const fine = Buffer.from(lawn), near = new Map<string, [number, number][]>(); for (const q of line) { const k = `${Math.floor(q[0] / 8)},${Math.floor(q[1] / 8)}`; (near.get(k) ?? near.set(k, []).get(k)!).push(q); }
  for (let k = 0; k < fine.length; k++) { if (dp[k] > 3 || (!lawn[k] && (dr[k] <= 5.2 || db[k] <= 2.6 || other[k] || dc[k] > 4))) continue; const x = PENN.x0 + (k % W) + 0.5, z = PENN.z0 + Math.floor(k / W) + 0.5; if (DOORS.some(([a, b]) => Math.hypot(a - x, b - z) <= 4.5)) continue; let d = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of near.get(`${Math.floor(x / 8) + i},${Math.floor(z / 8) + j}`) ?? []) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z)); fine[k] = Math.max(0, Math.min(255, Math.round((d - 1.9 + 0.5) * 255))); }
  const T = 86; for (let tz = 0; tz < H; tz += T) for (let tx = 0; tx < W; tx += T) { const w = Math.min(T, W - tx), h = Math.min(T, H - tz), m = Buffer.alloc(w * h); let any = false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (fine[(tz + j) * W + tx + i]) { m[j * w + i] = fine[(tz + j) * W + tx + i]; any = true; } if (!any) continue; const head = Buffer.alloc(12); head.writeFloatLE(PENN.x0 + tx, 0); head.writeFloatLE(PENN.z0 + tz, 4); head.writeUInt16LE(w, 8); head.writeUInt16LE(h, 10); parts.push(head, m); wparts.push(head, Buffer.alloc(w * h)); n++; }
  // trees, twelve years in the ground in 1974: loose groups, clear of balconies, paths and each other, and rows behind the sidewalks
  const dl = dist(hole), trees: number[][] = [], old: number[][] = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/parks.json'), 'utf8')).trees, rn = (a: number, b: number) => { let h = Math.imul(a + 811, 0x27d4eb2d) ^ Math.imul(b + 97, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const put = (x: number, z: number, i: number, j: number, room: number) => { const k = Math.floor(z - PENN.z0) * W + Math.floor(x - PENN.x0); if (x < PENN.x0 || x >= PENN.x1 || z < PENN.z0 || z >= PENN.z1 || !lawn[k] || dl[k] < 1.4 || db[k] < 6.5 || dp[k] < 2.2) return; if ([...trees, ...old].some((t) => Math.hypot(t[0] - x, t[1] - z) < room)) return; const u = rn(i, j + 5000), a = rn(i + 900, j); trees.push([+x.toFixed(1), +z.toFixed(1), +(13 + a * 2.5).toFixed(1), +(3.6 + a).toFixed(1), u < 0.55 ? 0 : u < 0.8 ? 2 : 3]); };
  for (let j = 0; j < H / 9; j++) for (let i = 0; i < W / 9; i++) { const row = dr[Math.min(H - 1, Math.floor(j * 9 + 4)) * W + Math.min(W - 1, Math.floor(i * 9 + 4))] < 13; if (rn(i, j) < (row ? 0.85 : 0.5 + 0.4 * Math.sin(i * 0.9 + j * 0.5))) put(PENN.x0 + i * 9 + 1 + rn(i, j + 300) * 7, PENN.z0 + j * 9 + 1 + rn(i + 300, j) * 7, i, j, 7); }
  fs.writeFileSync(path.join(ROOT, 'public/vegetation/grounds.json'), JSON.stringify({ note: 'tools/vegetation/lawns.ts: trees on the lawns of Penn South [x, z, height, crown radius, kind]', trees }) + '\n');
  console.log(`Penn South: ${m2} m2 of lawn, ${trees.length} trees`);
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
