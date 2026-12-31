/** Street furniture that stands in the roadway (the pipeline places it from junction angles, and some junctions are skewed).
 *    npx tsx tools/streets/furniture.ts          lists it
 *    npx tsx tools/streets/furniture.ts --write  moves it back to its curb in public/data/furniture.json, order kept (gameplay ids are indices)
 *  Run after tools/pipeline/build.ts, which writes the file from scratch. */
import fs from 'node:fs'; import { placeStreetLights } from '../../src/world/StreetLights'; import { GroundKind, readChunk } from '../../src/shared/chunkFormat';
const F = 'public/data/furniture.json', furn = JSON.parse(fs.readFileSync(F, 'utf8')) as { items: [string, number, number, number][]; signals: number[][]; signs: [number, number, number, string, string][] };
// set out by hand, always from the same place, so that the tool can run again on any map: Greeley Square's stand (on maps from before the engine's 381563dd0 a house is in the way, and the rules below step it aside)
for (const [t, x, z, yaw] of [['newsstand', -314.85, -755.4, 0]] as [string, number, number, number][]) { const q = furn.items.find((i) => i[0] === t && Math.hypot(i[1] - x, i[2] - z) < 6); if (q) { q[1] = x; q[2] = z; q[3] = yaw; } else furn.items.push([t, x, z, yaw]); }
const world = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')), S = world.chunkSize as number;
const inRing = (x: number, z: number, r: ArrayLike<number>) => { let s = false; for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) { const a = r[2 * i + 1], b = r[2 * j + 1]; if (a > z !== b > z && x < ((r[2 * j] - r[2 * i]) * (z - a)) / (b - a) + r[2 * i]) s = !s; } return s; };
const cache = new Map<string, ReturnType<typeof readChunk> | null>();
const chunk = (i: number, j: number) => { const k = `${i}_${j}`; if (!cache.has(k)) { const f = `public/data/chunks/${k}.bin`; cache.set(k, fs.existsSync(f) ? readChunk(new Uint8Array(fs.readFileSync(f)).buffer) : null); } return cache.get(k)!; };
/** 'walk', 'built' or 'road' */
function on(x: number, z: number): string {
  const i = Math.floor(x / S), j = Math.floor(z / S), c = chunk(i, j); if (!c) return 'none'; const lx = x - (i + 0.5) * S, lz = z - (j + 0.5) * S;
  if (c.buildings.some((b) => inRing(lx, lz, b.rings[0]))) return 'built';
  return c.ground.some((g) => g.kind !== GroundKind.Road && inRing(lx, lz, g.rings[0]) && !g.rings.slice(1).some((r) => inRing(lx, lz, r))) ? 'walk' : 'road';
}
/** clear = the whole foot is on the sidewalk */
const foot = (x: number, z: number, r: number) => on(x, z) === 'walk' && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => on(x + r * Math.cos(k * Math.PI / 4), z + r * Math.sin(k * Math.PI / 4)) === 'walk');
const R: Record<string, number> = { callbox: 0.2, payphone: 0.6, mailbox: 0.35, meter: 0.08, newsstand: 1.0, trash: 0.32, busstop: 0.1, hydrant: 0.18, signal: 0.12, sign: 0.08 };
const spots = [...furn.items.map((q, i) => ({ t: q[0], x: q[1], z: q[2], set: (x: number, z: number) => { q[1] = x; q[2] = z; }, id: `furn.${q[0]}.${i}` })), ...furn.signals.map((q, i) => ({ t: 'signal', x: q[0], z: q[1], set: (x: number, z: number) => { q[0] = x; q[1] = z; }, id: `signal.${i}` })), ...furn.signs.map((q, i) => ({ t: 'sign', x: q[0], z: q[1], set: (x: number, z: number) => { q[0] = x; q[1] = z; }, id: `sign.${i}` }))];
let bad = 0, moved = 0; const count: Record<string, number> = {};
for (const s of spots) {
  const r = R[s.t] ?? 0.3; if (on(s.x, s.z) === 'none' || foot(s.x, s.z, r)) continue; bad++; count[s.t] = (count[s.t] ?? 0) + 1;
  // the nearest place where the whole foot, and 0.35 m to the curb, is sidewalk, clear of everything else
  let best: [number, number] | null = null;
  for (const [curb, gap, far] of [[0.3, 0.6, 7], [0.1, 0.3, 14]]) for (let d = 0.1; d < far && !best; d += 0.1) for (let a = 0; a < 48; a++) { const x = s.x + d * Math.cos(a * Math.PI / 24), z = s.z + d * Math.sin(a * Math.PI / 24); if (foot(x, z, r + curb) && spots.every((o) => o === s || Math.hypot(o.x - x, o.z - z) > r + (R[o.t] ?? 0.3) + gap)) { best = [x, z]; break; } }
  if (process.argv.includes('--list') || !best) console.log(s.id, s.x, s.z, on(s.x, s.z), best ? `-> ${best.map((v) => v.toFixed(2))}` : 'no room');
  if (best) { moved++; s.x = +best[0].toFixed(2); s.z = +best[1].toFixed(2); s.set(s.x, s.z); }
}
// a payphone's front looks to the sidewalk: who calls does not stand in the gutter
{ let turned = 0; for (const q of furn.items) if (q[0] === 'payphone') { const free = (a: number) => { for (let s = 0.4; s <= 2.2; s += 0.1) for (const w of [-0.35, 0, 0.35]) if (on(q[1] + Math.sin(a) * s + Math.cos(a) * w, q[2] + Math.cos(a) * s - Math.sin(a) * w) !== 'walk') return false; return true; };
  if (!free(q[3]) && on(q[1], q[2]) !== 'none') { const to = [Math.PI, Math.PI / 2, -Math.PI / 2].map((d) => q[3] + d).find(free); if (to !== undefined) { q[3] = +Math.atan2(Math.sin(to), Math.cos(to)).toFixed(3); turned++; } else console.log('payphone without room before it', q[1], q[2]); } }
  console.log(turned, 'payphones turned to the sidewalk'); }
// room to walk: sidewalk left between the piece and the wall, straight away from the curb (m)
const room = (x: number, z: number, r: number) => { let dir = -1, near = 9; for (let a = 0; a < 32; a++) for (let d = 0.1; d < Math.min(near, 5); d += 0.1) if (on(x + d * Math.cos(a * Math.PI / 16), z + d * Math.sin(a * Math.PI / 16)) === 'road') { near = d; dir = a; break; } if (dir < 0) return 9; const c = -Math.cos(dir * Math.PI / 16), q = -Math.sin(dir * Math.PI / 16); let d = r; while (d < 9 && on(x + c * d, z + q * d) === 'walk') d += 0.05; return d - r; };
// the poles that other files place: lamps (streets.json) and the sim's signal heads are not in this file, so sim's list of jams names them
const LAMPS = placeStreetLights(JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')));
const WIDE = new Set(['payphone', 'newsstand', 'mailbox', 'trash', 'callbox']), jams = [{ x: -390.7, z: -999.1, r: 3.2 }, { x: 23.8, z: 47.3, r: 0.4 }, { x: -581.8, z: -358, r: 0.4 }, { x: -581.9, z: -830.6, r: 0.4 }, { x: -531.7, z: -1392.6, r: 0.4 },
  { x: -563.65, z: -1535.8, r: 0.4 }, { x: -563.27, z: -1536.96, r: 0.4 }, { x: -622.12, z: -1142.1, r: 0.4 }, { x: -890.66, z: -282.11, r: 0.4 }, { x: -183.42, z: -516.8, r: 0.4 }]; let tight = 0, eased = 0;
for (const s of spots) {
  const r = R[s.t] ?? 0.3; if (!WIDE.has(s.t) && s.t !== 'hydrant') continue; const jam = jams.find((j) => Math.hypot(j.x - s.x, j.z - s.z) < j.r), w = room(s.x, s.z, r); if (!jam && w >= 1.2) continue; tight++;
  let best: [number, number] | null = null; const far = s.t === 'hydrant' ? 25 : 40;
  for (let d = 0.3; d < far && !best; d += 0.3) for (let a = 0; a < 48; a++) { const x = s.x + d * Math.cos(a * Math.PI / 24), z = s.z + d * Math.sin(a * Math.PI / 24); if (!foot(x, z, r + 0.25) || foot(x, z, r + 1.1) || jams.some((j) => Math.hypot(j.x - x, j.z - z) < j.r + 2) || room(x, z, r) < 1.5 || spots.some((o) => o !== s && Math.hypot(o.x - x, o.z - z) < r + (R[o.t] ?? 0.3) + 1.5) || LAMPS.some((o) => Math.hypot(o.x - x, o.z - z) < r + 1.4)) continue; best = [x, z]; break; }
  if (process.argv.includes('--list') || jam) console.log(s.id, s.x, s.z, `${w.toFixed(2)} m left`, best ? `-> ${best.map((v) => v.toFixed(2))}, ${room(best[0], best[1], r).toFixed(2)} m` : 'stays');
  if (best) { eased++; s.x = +best[0].toFixed(2); s.z = +best[1].toFixed(2); s.set(s.x, s.z); }
}
// nothing leans on a lamp: a piece within reach of one goes along the curb, at its own distance from it
{
  const segs = (JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { w: number; p: number[]; g?: number }[]).filter((q) => !q.g).flatMap((q) => Array.from({ length: q.p.length / 2 - 1 }, (_, i) => [q.p[2 * i], q.p[2 * i + 1], q.p[2 * i + 2] - q.p[2 * i], q.p[2 * i + 3] - q.p[2 * i + 1], q.w / 2]));
  const curb = (x: number, z: number) => { let d = 99; for (const [a, b, u, v, h] of segs) { const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t) - h); } return d; };
  const goods = ['curbtrash', 'shopwork', 'busstops'].flatMap((f) => (JSON.parse(fs.readFileSync(`public/data/${f}.json`, 'utf8')) as [string, number, number][]).map((q) => ({ x: q[1], z: q[2] }))), doors = new Set(['signal', 'sign']); let slid = 0, stuck = 0;
  for (const s of spots) { const r = R[s.t] ?? 0.3, gap = r + 0.42; if (doors.has(s.t) || !LAMPS.some((l) => Math.hypot(l.x - s.x, l.z - s.z) < gap)) continue; const c = curb(s.x, s.z); let best: [number, number] | null = null;
    for (let d = 0.5; d < 4 && !best; d += 0.25) for (let a = 0; a < 64 && !best; a++) { const x = s.x + d * Math.cos(a * Math.PI / 32), z = s.z + d * Math.sin(a * Math.PI / 32); if (foot(x, z, r) && Math.abs(curb(x, z) - c) < 0.06 && LAMPS.every((l) => Math.hypot(l.x - x, l.z - z) > r + 0.8) && goods.every((g) => Math.hypot(g.x - x, g.z - z) > r + 0.6) && spots.every((q) => q === s || Math.hypot(q.x - x, q.z - z) > r + (R[q.t] ?? 0.3) + 0.5)) best = [x, z]; }
    if (best) { slid++; s.x = +best[0].toFixed(2); s.z = +best[1].toFixed(2); s.set(s.x, s.z); } else stuck++; }
  console.log(`${slid} slid away from a lamp, ${stuck} with no room to`);
}
console.log(`${tight} with under 1.2 m to walk past (or in a jam sim found), ${eased} moved to where 1.5 m is left`);
console.log(`${spots.length} pieces, ${bad} not wholly on a sidewalk, ${moved} can move`, count);
if (process.argv.includes('--write')) fs.writeFileSync(F, JSON.stringify(furn));
