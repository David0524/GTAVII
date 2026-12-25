/** The wholesale trade's goods on the sidewalk, against the piers between shop doors (streets, asked for by exteriors 3).
 *    npx tsx tools/streets/shopWork.ts <tenderloin_bays.json> [garment_doors.json]   ->  public/data/shopwork.json  [type, x, z, yaw][]
 *  garment_doors.json is exteriors' too (content/exteriors, claude/exteriors-garment-74): street doors to keep clear, and the food shops.
 *  The bays file is exteriors' (docs/exteriors, claude/exteriors-tenderloin-74): every front, its piers and doors. Nothing within
 *  0.6 m of a door's jamb, nor near the Corwin's door where missions play; 2 m stay free to walk; clear of furniture and trash. */
import fs from 'node:fs'; import { WORK } from '../../src/world/streets/workKit'; import { FLOWERS } from '../../src/world/streets/flowerKit'; import { GEAR, STAND } from '../../src/world/streets/produceKit'; import { onWalk } from './onWalk'; import { FREIGHT } from '../../src/world/streets/freightDoors'; import { BASKETS, PLACES } from '../../src/world/streets/places'; import { stairClearance } from '../../src/world/exteriors/props'; import { placeStreetLights } from '../../src/world/StreetLights';
type Face = { a: number[]; b: number[]; length: number; pierCentres?: number[]; doors: { s: number; w: number }[] };
const J = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), bays = J(process.argv[2]) as { fronts: { id: string; faces: Face[] }[] }, furn = J('public/data/furniture.json');
const segs = (J('public/data/streets.json') as { n?: string; w: number; p: number[]; g?: number }[]).filter((s) => !s.g).flatMap((s) => s.p.slice(2).flatMap((_, i) => (i % 2 ? [] : [{ n: s.n ?? '', ax: s.p[i], az: s.p[i + 1], dx: s.p[i + 2] - s.p[i], dz: s.p[i + 3] - s.p[i + 1], h: s.w / 2 }])));
/** meters to the nearest roadway's edge, and that street */
const road = (x: number, z: number) => { let d = 99, n = ''; for (const s of segs) { const t = Math.min(1, Math.max(0, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / (s.dx * s.dx + s.dz * s.dz || 1))), q = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.h; if (q < d) { d = q; n = s.n; } } return { d, n }; };
const things: { x: number; z: number; r: number }[] = [...furn.items.map((q: number[]) => ({ x: q[1], z: q[2], r: String(q[0]) === 'newsstand' ? 2.2 : 0.4 })), ...furn.signals.map((q: number[]) => ({ x: q[0], z: q[1], r: 0.4 })), ...furn.signs.map((q: number[]) => ({ x: q[0], z: q[1], r: 0.2 })), ...J('public/data/curbtrash.json').map((q: number[]) => ({ x: q[1], z: q[2], r: 0.45 })), ...placeStreetLights(J('public/data/streets.json')).map((p) => ({ x: p.x, z: p.z, r: 0.3 }))];
const out: [string, number, number, number][] = [...STAND.map(([x, z, yaw]): [string, number, number, number] => ['produce', x, z, yaw]), ...GEAR], no: Record<string, number> = {}, skip = (k: string) => { no[k] = (no[k] ?? 0) + 1; };
for (const f of bays.fronts) f.faces.forEach((F, fi) => {
  if (F.length < 6) return; const ux = (F.b[0] - F.a[0]) / F.length, uz = (F.b[1] - F.a[1]) / F.length, mx = (F.a[0] + F.b[0]) / 2, mz = (F.a[1] + F.b[1]) / 2;
  const sg = road(mx - uz * 2, mz + ux * 2).d < road(mx + uz * 2, mz - ux * 2).d ? 1 : -1, nx = -uz * sg, nz = ux * sg, on = road(mx + nx * 2, mz + nz * 2);
  const broadway = on.n === 'Broadway' && mz < -345 && mz > -745, w31 = on.n === 'West 31st Street' && mx < -245 && mx > -330, market = on.n === 'West 28th Street' && mx < -345 && mx > -592; if (!broadway && !w31 && !market) return;
  let q = 7; for (const c of f.id + fi) q = Math.imul(q ^ c.charCodeAt(0), 16777619) >>> 0; const R = () => { q = (q + 0x6d2b79f5) >>> 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const put: number[][] = [];
  // the flower market fills the wall between the doors, side by side
  const spots = market ? Array.from({ length: Math.floor(F.length / 0.15) }, (_, i) => 0.3 + i * 0.15) : F.pierCentres ?? [];
  for (const pier of spots) {
    if (R() > (market ? 0.6 : broadway ? 0.62 : 0.4)) continue; const u = R(), t = market ? (u < 0.4 ? 'flowerpails' : u < 0.6 ? 'flowerbench' : u < 0.87 ? 'flowerplants' : 'flowerboxes') : broadway ? (u < 0.5 ? 'stack' : u < 0.72 ? 'bales' : u < 0.9 ? 'handtruck' : 'trashcan') : u < 0.5 ? 'trashcan' : u < 0.85 ? 'bundles' : 'stack';
    const W = WORK[t] ?? FLOWERS[t] ?? { half: 0.3, deep: 0.55, r: 0.3 }, clear = (s: number) => s - W.half > 0.25 && s + W.half < F.length - 0.25 && F.doors.every((d) => Math.abs(d.s - s) > d.w / 2 + W.half + 0.6) && put.every((p) => Math.abs(p[0] - s) > p[1] + W.half + 0.12);
    const s = (market ? [0] : [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]).map((o) => pier + o).find(clear); if (s === undefined) { skip('a door or the corner'); continue; }
    const o = W.deep / 2 + 0.06, x = F.a[0] + ux * s + nx * o, z = F.a[1] + uz * s + nz * o;
    if (road(F.a[0] + ux * s + nx * W.deep, F.a[1] + uz * s + nz * W.deep).d < (market ? 2.1 : 2.6)) { skip('too little sidewalk'); continue; }
    if (!onWalk(x, z)) { skip('no sidewalk there'); continue; }
    if (Math.hypot(x + 282.1, z + 675.1) < 5) { skip('the Corwin door'); continue; }
    if ([[-199.53, -570.85], [-195.49, -559.67], [-208.32, -531.21], [-191.44, -548.89]].some(([a, b]) => Math.hypot(a - x, b - z) < 0.5)) { skip('sim saw people held up there'); continue; }
    if (things.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + W.r + 1.3) || stairClearance(x, z) < 1.5) { skip('furniture, trash or stairs'); continue; }
    put.push([s, W.half]); out.push([t, +x.toFixed(2), +z.toFixed(2), +(Math.atan2(nx, nz) + (t === 'trashcan' ? R() * 6 : (R() - 0.5) * 0.08)).toFixed(3)]);
  }
  // and a line of pails at the curb, broken before every door, so that people file between the two
  if (market) for (let s = 1.1; s < F.length - 1.1; s += 0.3) {
    const W = FLOWERS.flowercurb; let o = 1.5; while (o < 6 && road(F.a[0] + ux * s + nx * o, F.a[1] + uz * s + nz * o).d > 0.42 + W.deep / 2) o += 0.05; if (o >= 6 || R() > 0.55) continue;
    const x = F.a[0] + ux * s + nx * o, z = F.a[1] + uz * s + nz * o;
    if (o - W.deep / 2 - 0.88 < 1.7) { skip('curb: too little sidewalk'); continue; }
    if (F.doors.some((d) => Math.abs(d.s - s) < d.w / 2 + W.half + 0.2) || !onWalk(x, z)) { skip('curb: before a door'); continue; }
    if (things.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + W.half + 0.25) || out.some((h) => h[0] === 'flowercurb' && Math.hypot(h[1] - x, h[2] - z) < 2 * W.half + 0.25) || stairClearance(x, z) < 1.7) { skip('curb: furniture, trash or stairs'); continue; }
    out.push(['flowercurb', +x.toFixed(2), +z.toFixed(2), +(Math.atan2(nx, nz) + (R() < 0.5 ? Math.PI : 0) + (R() - 0.5) * 0.06).toFixed(3)]);
  }
});
// Ninth Avenue's food shops: crates on end by the window, clear of every door
const G = process.argv[3] ? (J(process.argv[3]) as { doors: number[][]; shops: { x: number; z: number; yaw: number; width: number; food?: string }[] }) : { doors: [], shops: [] };
const byDoor = (x: number, z: number, r: number) => G.doors.some(([a, b, yaw, w]) => { const c = Math.cos(yaw), n = Math.sin(yaw), u = (x - a) * c - (z - b) * n, v = (x - a) * n + (z - b) * c; return Math.abs(u) < w / 2 + r + 0.1 && Math.abs(v) < 2; });
let food = 0; for (const f of G.shops) if (f.food) { const nx = -Math.sin(f.yaw), nz = -Math.cos(f.yaw), n = /produce|fish|poultry/.test(f.food) ? 4 : 2; let k = 0;
  for (const u of [0.42, -0.42, 0.27, -0.27, 0.12, -0.12]) { if (k >= n) break; const s = u * f.width, x = f.x + Math.cos(f.yaw) * s + nx * 0.36, z = f.z - Math.sin(f.yaw) * s + nz * 0.36;
    if (byDoor(x, z, 0.3) || !onWalk(x, z) || things.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.9) || out.some((h) => Math.hypot(h[1] - x, h[2] - z) < 0.62) || stairClearance(x, z) < 1.2) { skip('food: a door or furniture'); continue; }
    out.push(['crates', +x.toFixed(2), +z.toFixed(2), +(Math.atan2(nx, nz) + ((k * 0.37) % 0.3) - 0.15).toFixed(3)]); k++; food++; } }
console.log(food, 'crates by the food shops');
// beside the garment trade's freight doors, never before one; the ten that stand open keep 3 m clear for sim's racks
const doors = FREIGHT.map(([x, z, yaw, w]) => ({ x, z, w, tx: Math.cos(yaw), tz: -Math.sin(yaw), nx: Math.sin(yaw), nz: Math.cos(yaw) })); let freight = 0;
FREIGHT.forEach(([dx, dz, yaw, w, open], i) => { if (open) return; const d = doors[i]; let q = Math.imul(i + 11, 2654435761) >>> 0; const R = () => { q = (q + 0x6d2b79f5) >>> 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const side of [-1, 1]) { if (R() > 0.6) continue; const u = R(), t = u < 0.45 ? 'cardboard' : u < 0.72 ? 'stack' : u < 0.88 ? 'bales' : 'handtruck', W = WORK[t], s = side * (w / 2 + 0.35 + W.half), o = W.deep / 2 + 0.06, x = dx + d.tx * s + d.nx * o, z = dz + d.tz * s + d.nz * o;
    if (road(dx + d.tx * s + d.nx * W.deep, dz + d.tz * s + d.nz * W.deep).d < 2.4) { skip('freight: too little sidewalk'); continue; }
    if (!onWalk(x, z)) { skip('freight: no sidewalk there'); continue; }
    if (byDoor(x, z, W.half)) { skip('freight: a street door'); continue; }
    if (doors.some((e, j) => { const a = (x - e.x) * e.tx + (z - e.z) * e.tz, b = (x - e.x) * e.nx + (z - e.z) * e.nz; return Math.abs(a) < e.w / 2 + W.half + 0.3 && b > -1 && b < 3 || (FREIGHT[j][4] === 1 && Math.hypot(x - e.x, z - e.z) < e.w / 2 + 3 + W.half); })) { skip('freight: before another freight door'); continue; }
    if (things.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + W.r + 1.1) || stairClearance(x, z) < 1.5 || out.some((h) => Math.hypot(h[1] - x, h[2] - z) < W.r + 0.9)) { skip('freight: furniture, trash or goods'); continue; }
    out.push([t, +x.toFixed(2), +z.toFixed(2), +(yaw + (R() - 0.5) * 0.08).toFixed(3)]); freight++; } });
console.log(freight, 'pieces by freight doors');
for (const [x, z, yaw] of BASKETS) out.push(['trash', x, z, yaw]);
// the dirtiest blocks (places.ts, `filth` over 1): what has a body among the litter, close in at the wall and the curb, thin before the doors
{ let q = 74, n2 = 0; const R = () => { q = (q + 0x6d2b79f5) >>> 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const p of PLACES) { if (p.kind !== 'worn' || (p.filth ?? 1) <= 1) continue; const long = p.x1 - p.x0 > p.z1 - p.z0, L = long ? p.x1 - p.x0 : p.z1 - p.z0, mid = long ? (p.z0 + p.z1) / 2 : (p.x0 + p.x1) / 2;
    for (const s of [-1, 1]) for (let t = 1 + R() * 3; t < L - 1; t += 2.2 + R() * R() * 15 / p.filth!) {
      const at = (o: number, along = 0): [number, number] => (long ? [p.x0 + t + along, mid + s * o] : [mid + s * o, p.z0 + t + along]); let o = 0; while (o < 7 && onWalk(...at(o))) o += 0.05; if (o < 1 || o >= 7) continue; o -= 0.06;
      if (![-0.5, 0, 0.5].every((d) => onWalk(...at(o - 0.03, d)) && onWalk(...at(o - 0.5, d)))) continue; const [x, z] = at(o);
      if (byDoor(x, z, 0.4) || things.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + 0.25) || stairClearance(x, z) < 1) { skip('litter: a door or furniture'); continue; }
      out.push(['litter', +x.toFixed(2), +z.toFixed(2), +((long ? (s > 0 ? Math.PI : 0) : s > 0 ? -Math.PI / 2 : Math.PI / 2) + (R() - 0.5) * 0.3).toFixed(3)]); n2++; } }
  console.log(n2, 'heaps of litter'); }
fs.writeFileSync('public/data/shopwork.json', JSON.stringify(out)); const n: Record<string, number> = {}; for (const q of out) n[q[0]] = (n[q[0]] ?? 0) + 1; console.log(out.length, n, 'left out:', no);
