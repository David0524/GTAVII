/**
 * One street block as data for Unreal (docs/unreal/ASSETS.md, section 8), out of public/data:
 *   npx tsx tools/unreal/exportBlock.ts --area=fifth_23rd --box=x0,x1,z0,z1 [--out=unreal/Import/_generated]
 * Writes unreal/Data/blocks/<area>.json (committed) and two generated pieces: the ground with its curbs and paint, and gray shells of all buildings,
 * one node each, so that a missing house is visible as a gap and not as a hole.
 */
import fs from 'node:fs'; import earcut from 'earcut';
import { readChunk, GroundKind, PaintKind, type BuildingRec } from '../../src/shared/chunkFormat';
import { CHUNK_SIZE } from '../../src/shared/geo';
import { CURB_HEIGHT, heightAt, setTerrainData } from '../../src/shared/terrain';
import { placeStreetLights } from '../../src/world/StreetLights';
import { HEAD_OUT, HEAD_Y } from '../../src/world/streets/poleKit';
import { HERO_BUILDINGS } from '../../src/world/exteriors/buildings';
import { solid, writePiece, type Part, type Surface } from './glb';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?(.*)$/.exec(a)!; return [m[1], m[2]]; }));
const AREA = opt.area ?? 'fifth_23rd', OUT = opt.out ?? 'unreal/Import/_generated', [X0, X1, Z0, Z1] = (opt.box ?? '-640,60,-170,120').split(',').map(Number);
if (![X0, X1, Z0, Z1].every(Number.isFinite) || X0 >= X1 || Z0 >= Z1) throw new Error('--box=x0,x1,z0,z1');
const json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), bytes = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
setTerrainData(bytes('public/data/terrain.bin'));
const r2 = (v: number) => Math.round(v * 100) / 100, r3 = (v: number) => Math.round(v * 1000) / 1000, deg = (v: number) => Math.round(v * 18000 / Math.PI) / 100;
const inside = (x: number, z: number) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1;
type P2 = [number, number];
const KIND = { [GroundKind.Road]: 'road', [GroundKind.Sidewalk]: 'sidewalk', [GroundKind.Park]: 'park', [GroundKind.Lot]: 'lot', [GroundKind.Plaza]: 'plaza' } as Record<number, string>;
const PAINT = { [PaintKind.LaneDash]: 'lane_dash', [PaintKind.Yellow]: 'yellow', [PaintKind.CrosswalkLine]: 'crosswalk', [PaintKind.StopBar]: 'stop_bar' } as Record<number, string>;
/** as the game draws them: a lot sits 4 cm over the sidewalk under it */
const LIFT: Record<string, number> = { road: 0, sidewalk: CURB_HEIGHT, plaza: CURB_HEIGHT, park: CURB_HEIGHT, lot: CURB_HEIGHT + 0.04 };

const ground: { kind: string; rings: P2[][] }[] = [], paint: { kind: string; width: number; pts: P2[] }[] = [], buildings = new Map<number, BuildingRec & { world: P2[][] }>(), doors: object[] = [];
for (let i = Math.floor(X0 / CHUNK_SIZE); i <= Math.floor(X1 / CHUNK_SIZE); i++) for (let j = Math.floor(Z0 / CHUNK_SIZE); j <= Math.floor(Z1 / CHUNK_SIZE); j++) {
  const f = `public/data/chunks/${i}_${j}.bin`; if (!fs.existsSync(f)) continue;
  const c = readChunk(bytes(f)), ox = (i + 0.5) * CHUNK_SIZE, oz = (j + 0.5) * CHUNK_SIZE;
  const w = (r: Float32Array): P2[] => Array.from({ length: r.length / 2 }, (_, k) => [r2(r[2 * k] + ox), r2(r[2 * k + 1] + oz)]), touches = (p: P2[]) => Math.max(...p.map((q) => q[0])) >= X0 && Math.min(...p.map((q) => q[0])) <= X1 && Math.max(...p.map((q) => q[1])) >= Z0 && Math.min(...p.map((q) => q[1])) <= Z1;
  for (const g of c.ground) { const rings = g.rings.map(w); if (touches(rings[0])) ground.push({ kind: KIND[g.kind], rings }); }
  for (const p of c.paint) { const pts = w(p.pts); if (touches(pts)) paint.push({ kind: PAINT[p.kind], width: p.width, pts }); }
  for (const b of c.buildings) { const world = b.rings.map(w); if (touches(world[0]) && !buildings.has(b.id)) buildings.set(b.id, Object.assign(b, { world })); }
  for (const d of c.doors) if (inside(d.x + ox, d.z + oz)) doors.push({ game_id: d.buildingId, p: [r2(d.x + ox), r2(d.z + oz)], yaw: deg(d.yaw), style: d.style, w: d.width, h: d.height, enterable: d.enterable });
}
const heroes = new Map(Object.values(HERO_BUILDINGS).filter((h) => h.gameId && !h.base).map((h) => [h.gameId as number, h.id]));
const furniture = json('public/data/furniture.json'), put: { id: string; asset: string; p: number[]; yaw: number; vary?: number }[] = [], count: Record<string, number> = {};
const stand = (type: string, asset: string, x: number, z: number, yaw: number, vary = 0) => { if (!inside(x, z)) return; count[type] = (count[type] ?? 0) + 1; put.push({ id: `${type}_${String(count[type]).padStart(3, '0')}`, asset, p: [x, r3(heightAt(x, z) + CURB_HEIGHT), z], yaw: deg(yaw), ...(vary ? { vary } : {}) }); };
for (const [type, x, z, yaw] of furniture.items) stand(type, `sm_${type}`, x, z, yaw);
for (const [x, z, yaw] of furniture.signals) stand('signal', 'sm_vehicle_signal', x, z, yaw);
const signs = furniture.signs.filter((s: [number, number]) => inside(s[0], s[1])).map(([x, z, yaw, a, b]: [number, number, number, string, string]) => { stand('sign', 'sm_sign_pole', x, z, yaw); return { put: put[put.length - 1].id, names: [a, b] }; });
json('public/data/curbtrash.json').forEach(([type, x, z, yaw]: [string, number, number, number], k: number) => stand(type, `sm_${type}`, x, z, yaw, 1 + (k % 97)));
const lamps = placeStreetLights(json('public/data/streets.json')).filter((l) => inside(l.x, l.z)).map((l) => { stand('lamp', 'sm_street_lamp', l.x, l.z, l.yaw); const q = put[put.length - 1]; q.p = [r3(l.x), r3(l.y), r3(l.z)];
  return { put: q.id, p: [r3(l.x - Math.sin(l.yaw) * HEAD_OUT), r3(l.y + HEAD_Y), r3(l.z - Math.cos(l.yaw) * HEAD_OUT)], kind: l.sodium ? 'sodium' : 'mercury' }; });

const data = { area: AREA, box: [X0, X1, Z0, Z1], note: 'made by tools/unreal/exportBlock.ts out of public/data; meters, x east, y up, z south, yaw in degrees as three.js rotation.y',
  ground, paint, buildings: [...buildings.values()].map((b) => ({ game_id: b.id, year: b.year, style: b.style, floors: b.floors, from: b.minHeight, height: b.height, rings: b.world, ...(heroes.has(b.id) ? { asset: `sm_${heroes.get(b.id)!.toLowerCase()}` } : {}) })), doors, put, lamps, signs };
fs.mkdirSync('unreal/Data/blocks', { recursive: true });
const line = (v: unknown) => JSON.stringify(v);
fs.writeFileSync(`unreal/Data/blocks/${AREA}.json`, `{\n${Object.entries(data).map(([k, v]) => `"${k}": ${Array.isArray(v) && typeof v[0] === 'object' ? `[\n${v.map(line).join(',\n')}\n]` : line(v)}`).join(',\n')}\n}\n`);

// ---------------------------------------------------------------- shapes
class Shape {
  p: number[] = []; n: number[] = []; uv: number[] = []; idx: number[] = [];
  constructor(readonly material: string) {}
  v(x: number, y: number, z: number, n: number[], u: number, w: number) { this.p.push(x, y, z); this.n.push(...n); this.uv.push(u, w); return this.p.length / 3 - 1; }
  /** flat polygon with holes laid over the terrain, cut finely enough to follow it. An edge is always cut at its middle, by its length alone, so neighbors meet without cracks */
  drape(rings: P2[][], lift: number, most = 6) {
    const flat = rings.flat(2), holes: number[] = []; let at = 0; for (const r of rings.slice(0, -1)) { at += r.length; holes.push(at); }
    const at2 = rings.flat(), done = (a: P2, b: P2, c: P2) => { const ids = [a, b, c].map(([x, z]) => { const e = 0.5, nx = heightAt(x - e, z) - heightAt(x + e, z), nz = heightAt(x, z - e) - heightAt(x, z + e), l = Math.hypot(nx, 2 * e, nz); return this.v(x, heightAt(x, z) + lift, z, [nx / l, 2 * e / l, nz / l], x, z); }); this.idx.push(...ids); };
    const cut = (a: P2, b: P2, c: P2, depth = 0) => {
      const L = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]), l = [L(a, b), L(b, c), L(c, a)], m = l.indexOf(Math.max(...l));
      if (l[m] <= most || depth > 24) return done(a, b, c);
      const [p, q, o] = m === 0 ? [a, b, c] : m === 1 ? [b, c, a] : [c, a, b], h: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; cut(p, h, o, depth + 1); cut(h, q, o, depth + 1);
    };
    const t = earcut(flat, holes, 2);
    for (let k = 0; k < t.length; k += 3) { const [a, b, c] = [at2[t[k]], at2[t[k + 1]], at2[t[k + 2]]], up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); if (Math.abs(up) > 1e-6) (up > 0 ? cut(a, b, c) : cut(a, c, b)); }
  }
  /** an upright strip along a ring, facing away from its inside */
  skirt(ring: P2[], lo: (x: number, z: number) => number, hi: (x: number, z: number) => number, hole: boolean, most = 6) {
    const area = ring.reduce((s, [x, z], k) => { const q = ring[(k + 1) % ring.length]; return s + x * q[1] - q[0] * z; }, 0), pts = (area > 0) !== hole ? ring : [...ring].reverse(); let run = 0;
    pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) return; const n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], N = Math.max(1, Math.ceil(L / most));
      for (let q = 0; q < N; q++) { const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [x0, z0] = at(q / N), [x1, z1] = at((q + 1) / N), u0 = run + L * q / N, u1 = run + L * (q + 1) / N, [y0, y1, y2, y3] = [lo(x0, z0), lo(x1, z1), hi(x1, z1), hi(x0, z0)];
        const i = [this.v(x0, y0, z0, n, u0, -y0), this.v(x1, y1, z1, n, u1, -y1), this.v(x1, y2, z1, n, u1, -y2), this.v(x0, y3, z0, n, u0, -y3)]; this.idx.push(i[0], i[2], i[1], i[0], i[3], i[2]); }
      run += L; });
  }
  surface(): Surface { return solid({ material: this.material, position: this.p, normal: this.n, uv: this.uv, index: this.idx }); }
}
const COLORS: Record<string, { color: number[]; rough: number }> = { road: { color: [0.075, 0.073, 0.07], rough: 0.88 }, sidewalk: { color: [0.3, 0.29, 0.27], rough: 0.85 }, plaza: { color: [0.32, 0.3, 0.27], rough: 0.8 }, park: { color: [0.07, 0.1, 0.04], rough: 0.95 }, lot: { color: [0.12, 0.115, 0.11], rough: 0.92 }, curb: { color: [0.25, 0.24, 0.23], rough: 0.8 }, paint_white: { color: [0.5, 0.5, 0.47], rough: 0.7 }, paint_yellow: { color: [0.5, 0.33, 0.05], rough: 0.7 } };
const shapes = new Map<string, Shape>(), shape = (m: string) => shapes.get(m) ?? shapes.set(m, new Shape(m)).get(m)!;
for (const g of ground) { shape(g.kind).drape(g.rings, LIFT[g.kind]); if (g.kind !== 'road') g.rings.forEach((r, k) => shape('curb').skirt(r, (x, z) => heightAt(x, z) - 0.1, (x, z) => heightAt(x, z) + LIFT[g.kind], k > 0)); }
for (const p of paint) for (let k = 0; k + 1 < p.pts.length; k++) { const [a, b] = [p.pts[k], p.pts[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const nx = -(b[1] - a[1]) / L * p.width / 2, nz = (b[0] - a[0]) / L * p.width / 2;
  shape(p.kind === 'yellow' ? 'paint_yellow' : 'paint_white').drape([[[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]], 0.006, 3); }
const mats = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, { type: 'opaque', ...v, metal: 0 }]));
const say = (id: string, r: { bytes: number; triangles: number }) => console.log(`${id.padEnd(28)} ${(r.bytes / 1048576).toFixed(1)} MB, ${r.triangles} triangles`);
say(`sm_ground_${AREA}`, writePiece(OUT, [{ name: 'ground', surfaces: [...shapes.values()].map((s) => s.surface()) }], { id: `sm_ground_${AREA}`, kind: 'street', by: 'streets (draft made by tools/unreal)', draft: true, nanite: true, collision: 'complex', place: { p: [0, 0, 0], yaw: 0 }, materials: mats, sources: 'own work; NYC Open Data and OpenStreetMap outlines', not_exported: ['asphalt, patches, cobbles, manholes, gutters: plain colors here'] }));
const shells: Part[] = [];
for (const b of buildings.values()) { const s = new Shape('shell_gray'), out = b.world[0], base = out.reduce((a, [x, z]) => a + heightAt(x, z), 0) / out.length + CURB_HEIGHT, top = base + b.height, foot = b.minHeight ? base + b.minHeight : Math.min(...out.map(([x, z]) => heightAt(x, z))) - 0.3;
  b.world.forEach((r, k) => s.skirt(r, () => foot, () => top, k > 0, 1e9));
  const flat = b.world.flat(2), holes: number[] = []; let at = 0; for (const r of b.world.slice(0, -1)) { at += r.length; holes.push(at); } const q = b.world.flat(), t = earcut(flat, holes, 2);
  for (let k = 0; k < t.length; k += 3) { const [a, c, d] = [q[t[k]], q[t[k + 1]], q[t[k + 2]]], up = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]); if (Math.abs(up) < 1e-6) continue; s.idx.push(...(up > 0 ? [a, c, d] : [a, d, c]).map(([x, z]) => s.v(x, top, z, [0, 1, 0], x, z))); }
  shells.push({ name: `b_${b.id}`, surfaces: [s.surface()] }); }
say(`sm_shells_${AREA}`, writePiece(OUT, shells, { id: `sm_shells_${AREA}`, kind: 'building', by: 'unreal', draft: true, nanite: true, collision: 'complex', parts: 'separate', place: { p: [0, 0, 0], yaw: 0 }, materials: { shell_gray: { type: 'opaque', color: [0.18, 0.18, 0.18], rough: 0.9, metal: 0 } }, sources: 'own work; NYC Open Data outlines', not_exported: [] }));
console.log(`${AREA}: ${ground.length} ground pieces, ${paint.length} paint lines, ${buildings.size} buildings (${data.buildings.filter((b) => 'asset' in b).length} with a house of their own), ${doors.length} doors, ${put.length} things put, ${lamps.length} lamps`);
