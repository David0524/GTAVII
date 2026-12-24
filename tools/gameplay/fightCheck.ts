/**
 * Every fight and arrest of the story that begins indoors, begun by the game's own code (gameplay's beginCombatObjective; engine/CastStage's
 * holdUpSpot for a hold-up) in the rooms the build really has, from every spot the player can stand on (0.5 m apart) and looking four ways:
 *   floor    an opponent on another height than the floor the player stands on, or over nothing
 *   inside   an opponent in a wall or in the furniture
 *   apart    no way on foot between him and the player
 *   on him   an opponent less than a metre from the player
 *   hidden   the man of a hold-up is not to be seen in full, a pillar before him
 *   fewer    fewer of them than the story sends
 * and, from every eighth of those, eight seconds of play with the player standing still: in a fight with fists somebody has to have come within reach.
 *   never    nobody did
 * What it does not see: bodies in motion, doors that open, stairs and their landings, the neighbours' walls. Run from a tree with the rooms and the content:
 *   node --import tsx tools/gameplay/fightCheck.ts [json file] [mission number]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ringOf } from './ringOf';

const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const { decodeIndex } = await imp('src/interiors/indexFormat.ts'), { buildInterior } = await imp('src/interiors/build.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts'), { holdUpSpot } = await imp('src/engine/CastStage.ts'), { inFull } = await imp('src/engine/sceneFrame.ts'), { rig } = await imp('src/gameplay/tests/harness.ts');
type V3 = [number, number, number];
interface Box { c: number[]; h: number[]; yaw: number; pitch?: number }
interface Cell { name: string; unit?: string; variant?: unknown; outdoor?: boolean; box: number[] }
interface Slot { role: string; x: number; y: number; z: number; yaw: number }
interface Obj { place?: string; route?: string[]; safeZones?: string[]; id: string; type: string; mode?: string; room?: string; marker?: string; at?: string; to?: string; targets?: { count?: number }[]; waves?: unknown }
const units = new Map<string, { b: unknown; u: { id: string } }>(); for (const b of decodeIndex(read('public/data/interiors/index.json'), () => undefined).buildings) for (const u of b.units) units.set(u.id, { b, u });

function room(id: string) {
  const e = units.get(id); if (!e) return null; const B = buildInterior({ unit: e.u, building: e.b, quality: 'low', ring: ringOf(e.b), street: '', noBake: true }) as { colliders: Box[]; cells: Cell[]; slots: Slot[]; doors: { street: boolean; hinge: number[]; yaw: number; w: number; h: number }[] };
  // the street doors are shut, as they are until somebody opens one
  for (const d of B.doors) if (d.street) B.colliders.push({ c: [d.hinge[0] + Math.cos(d.yaw) * d.w / 2, d.hinge[1] + d.h / 2, d.hinge[2] - Math.sin(d.yaw) * d.w / 2], h: [d.w / 2, d.h / 2, 0.05], yaw: d.yaw });
  // a turned box, pitched or not, as the plane it is cut by: the same slabs as the game's, found through a 1 m grid
  const G = 1, grid = new Map<string, number[]>(), T = B.colliders.map((c) => { const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(-(c.pitch ?? 0)), sp = Math.sin(-(c.pitch ?? 0)); return { c: c.c, h: c.h, ax: [[cy, 0, -sy], [sy * sp, cp, cy * sp], [sy * cp, -sp, cy * cp]] }; });
  T.forEach((q, i) => { const r = Math.hypot(q.h[0], q.h[2], B.colliders[i].pitch ? q.h[1] : 0); for (let x = Math.floor((q.c[0] - r) / G); x <= Math.floor((q.c[0] + r) / G); x++) for (let z = Math.floor((q.c[2] - r) / G); z <= Math.floor((q.c[2] + r) / G); z++) { const k = `${x},${z}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); } });
  const ray = (o: V3, d: V3, max: number) => { let best: number | null = null; const seen = new Set<number>(), x1 = o[0] + d[0] * max, z1 = o[2] + d[2] * max;
    for (let a = Math.floor(Math.min(o[0], x1) / G); a <= Math.floor(Math.max(o[0], x1) / G); a++) for (let b = Math.floor(Math.min(o[2], z1) / G); b <= Math.floor(Math.max(o[2], z1) / G); b++) for (const i of grid.get(`${a},${b}`) ?? []) {
      if (seen.has(i)) continue; seen.add(i); const { c, h, ax } = T[i]; let t0 = 0, t1 = best ?? max, hit = true;
      for (let k = 0; k < 3 && hit; k++) { const A = ax[k], p = (o[0] - c[0]) * A[0] + (o[1] - c[1]) * A[1] + (o[2] - c[2]) * A[2], v = d[0] * A[0] + d[1] * A[1] + d[2] * A[2]; if (Math.abs(v) < 1e-9) { if (Math.abs(p) > h[k]) hit = false; continue; } let u = (-h[k] - p) / v, w = (h[k] - p) / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); if (t0 > t1) hit = false; }
      if (hit) best = t0; } return best; };
  return { B, ray };
}
const cellAt = (cells: Cell[], x: number, y: number, z: number) => cells.filter((c) => !c.variant && x >= c.box[0] - 0.05 && x <= c.box[3] + 0.05 && z >= c.box[2] - 0.05 && z <= c.box[5] + 0.05 && y >= c.box[1] - 0.6 && y <= c.box[4]).sort((a, b) => (a.box[3] - a.box[0]) * (a.box[5] - a.box[2]) - (b.box[3] - b.box[0]) * (b.box[5] - b.box[2]))[0] ?? null;

const only = process.argv[3] ? Number(process.argv[3]) : null, out: { fight: string; room: string; mode: string; begun: number; bad: Record<string, number>; example: Record<string, string> }[] = [];
const defs = ['missions', 'side'].flatMap((d) => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`))).filter((m) => m.objectives && (only === null || m.number === only)).sort((a, b) => (a.number ?? 99) - (b.number ?? 99));
const silent = console.warn; console.warn = () => undefined;
for (const m of defs) { let at = m.start?.marker ?? m.start?.at ?? ''; for (const o of m.objectives as Obj[]) { const own0 = o.type === 'combat' && o.place && o.place !== 'here' ? o.place : undefined, here = own0 ?? o.marker ?? o.at ?? o.route?.at(-1) ?? o.to ?? o.safeZones?.at(-1); if (here) at = here; if (o.type !== 'combat' || !at.startsWith('interior.')) continue;
  const id = (HERO_CHILDREN as Record<string, string>)[at] ?? at, R = room(id); if (!R) { console.log(`${m.id} ${o.id}: no room ${at}`); continue; } const { B, ray } = R;
  const own = (c: Cell | null) => !!c && !c.outdoor && (o.room ? c.name === o.room || c.unit === o.room : id === at || c.unit === at || c.name === at);
  const floorAt = (x: number, y: number, z: number) => { const t = ray([x, y + 1.0, z], [0, -1, 0], 2.4); return t === null ? null : y + 1.0 - t; };
  const clear = (x: number, y: number, z: number, r = 0.25) => { for (const h of [0.5, 1.2]) for (let k = 0; k < 8; k++) if (ray([x, y + h, z], [Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4)], r) !== null) return false; return true; };
  // the floor one can walk, joined up, from each patch of the room: 0.25 m steps
  const N = 0.25, patch = new Map<string, number>(), hs = new Map<string, number>(), key = (i: number, j: number, y: number) => `${i},${j},${Math.round(y)}`; let patches = 0;
  const walk = (x: number, y: number, z: number) => { const s: [number, number, number][] = [[Math.round(x / N), Math.round(z / N), y]], id0 = ++patches; while (s.length) { const [i, j, y0] = s.pop()!, y1 = floorAt(i * N, y0, j * N); if (y1 === null || Math.abs(y1 - y0) > 0.4) continue; const k = key(i, j, y1); if (patch.has(k) || !clear(i * N, y1, j * N, 0.2)) continue; if (Math.hypot(i * N - x, j * N - z) > 400) continue; patch.set(k, id0); hs.set(k, y1); s.push([i + 1, j, y1], [i - 1, j, y1], [i, j + 1, y1], [i, j - 1, y1]); } };
  const near = (x: number, y: number, z: number) => { let b: number | null = null, d = 0.5; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const I = Math.round(x / N) + i, J = Math.round(z / N) + j, p = patch.get(key(I, J, y)); if (p !== undefined && Math.hypot(I * N - x, J * N - z) < d) { d = Math.hypot(I * N - x, J * N - z); b = p; } } return b; };
  const mine = B.cells.filter((c) => !c.variant && own(c)), area = (c: Cell) => (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]), big = [...mine].sort((a, b) => area(b) - area(a))[0], cells = mine.filter((c) => Math.abs(c.box[1] - big.box[1]) < 1.2), stand: V3[] = [];
  for (const c of cells) for (let x = c.box[0] + 0.25; x < c.box[3]; x += 0.5) for (let z = c.box[2] + 0.25; z < c.box[5]; z += 0.5) { const y = floorAt(x, c.box[1] + 0.1, z); if (y === null || Math.abs(y - c.box[1]) > 0.8 || cellAt(B.cells, x, y + 0.1, z) !== c || !clear(x, y, z, 0.3)) continue; stand.push([x, y, z]); }
  // only where he can have come from: the biggest patch of the room (not the shaft, not behind a counter nobody opens)
  for (const p of stand) if (near(...p) === null) walk(...p); const size = new Map<number, number>(); for (const p of stand) { const q = near(...p); if (q !== null) size.set(q, (size.get(q) ?? 0) + 1); } const main = [...size].sort((a, b) => b[1] - a[1])[0]?.[0]; let from = stand.filter((p) => near(...p) === main); const all = from.length, step = Math.max(1, Math.ceil(from.length / 400)); from = from.filter((_, i) => i % step === 0);
  const slots = B.slots.filter((s) => own(cellAt(B.cells, s.x, s.y + 0.1, s.z))), sd = B.doors.find((d) => d.street), door = sd ? { x: sd.hinge[0] + Math.cos(sd.yaw) * sd.w / 2, y: sd.hinge[1], z: sd.hinge[2] - Math.sin(sd.yaw) * sd.w / 2 } : null;
  const want = (o.targets ?? []).reduce((s, t) => s + (t.count ?? 1), 0), bad: Record<string, number> = {}, example: Record<string, string> = {}; let begun = 0, played = 0;
  for (const [n, p] of from.entries()) for (let k = 0; k < 4; k++) {
    const r = rig(), miss = new Set<string>(); Object.assign(r.pos, p); r.dir[0] = Math.sin(k * Math.PI / 2 + 0.3); r.dir[2] = Math.cos(k * Math.PI / 2 + 0.3);
    r.g.world.fallback = { ray: (a: V3, d: V3, max: number) => { const t = ray(a, d, max); return t === null ? null : { t, material: 'wood', id: 'room' }; }, ground: () => -100 };
    const full = (q: { x: number; y: number; z: number }) => inFull((x: number, y: number, z: number, a: number, b: number, c: number, len: number) => ray([x, y, z], [a, b, c], len), { x: p[0], y: p[1], z: p[2] }, q), seen = process.env.OLD ? null : full;
    const spot = o.mode === 'takedown' ? holdUpSpot({ ground: (x: number, z: number, y0: number) => { const t = ray([x, y0, z], [0, -1, 0], 80); return t === null ? null : y0 - t; }, clear: (a: Slot, b: Slot) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return ray([a.x, a.y + 0.9, a.z], [dx / L, 0, dz / L], L + 0.35) === null && ray([b.x, b.y + 1, b.z], [0, -1, 0], 1.4) !== null; } }, seen, { x: p[0], y: p[1], z: p[2] }, door, slots) as Slot | null : null;
    if (spot) r.g.beginCombatObjective(o, [spot.x, spot.y, spot.z], Math.atan2(-(p[0] - spot.x), -(p[2] - spot.z)), true); else { // marked for the men of this fight (CastStage.fightSpots)
      const names = (o.targets ?? []).map((q) => /([a-z]+)$/.exec((q as { archetype?: string }).archetype ?? '')?.[1]).filter(Boolean), marked = slots.filter((s: Slot & { role: string }) => names.some((q) => new RegExp(`^${q}_(one|two|three|four)$`).test(s.role))).map((s: Slot) => [s.x, s.y, s.z]);
      r.g.beginCombatObjective(marked.length ? { ...o, spots: marked } : o, [p[0], 0, p[2]], 0); } begun++;
    const foes = [...r.g.ai.agents.values()] as { id: string; pos: V3; gun: unknown }[]; if (!o.waves && foes.length < Math.min(want, 6)) miss.add('fewer');
    for (const a of foes) { const y = floorAt(a.pos[0], a.pos[1], a.pos[2]), d = Math.hypot(a.pos[0] - p[0], a.pos[2] - p[2]); if (y === null || Math.abs(y - p[1]) > 0.4 || Math.abs(a.pos[1] - p[1]) > 0.4) miss.add('floor'); else if (!clear(a.pos[0], p[1], a.pos[2])) miss.add('inside'); else if (near(a.pos[0], p[1], a.pos[2]) !== main) miss.add('apart'); if (d < 1) miss.add('on him'); }
    if (spot && !full(spot)) miss.add('hidden');
    if (o.mode === 'melee' && k === 0 && n % 8 === 0) { played++; let close = 99; r.step(8, 1 / 20, () => { for (const a of foes) close = Math.min(close, Math.hypot(a.pos[0] - r.pos[0], a.pos[2] - r.pos[2])); }); if (close > 1.6) miss.add('never'); }
    if (process.env.WHY && miss.size && begun % 7 === 0) console.log('   ', p.map((v) => v.toFixed(2)).join(), k * 90, [...miss].join(), foes.map((a) => `${a.pos.map((v) => v.toFixed(2)).join()} in ${cellAt(B.cells, a.pos[0], p[1] + 0.1, a.pos[2])?.name}`).join(' | '));
    for (const q of miss) { bad[q] = (bad[q] ?? 0) + 1; example[q] ??= `${p.map((v) => v.toFixed(2)).join()} looking ${k * 90}°`; }
  }
  const row = { fight: `${m.number ? `M${m.number}` : m.id.replace('mission.', '')} ${o.id}`, room: o.room ?? at, mode: o.mode ?? '', begun, bad, example }; out.push(row);
  console.log(`${row.fight} [${row.mode}, ${want}] ${row.room.replace('interior.', '')}: ${from.length} of ${all} spots, begun ${begun} times; ${Object.entries(bad).map(([q, v]) => `${q} ${v} (${(100 * v / (q === 'never' ? played : begun)).toFixed(1)}%${q === 'never' ? ` of ${played} played out` : ''}, ${example[q]})`).join('; ') || (begun ? 'clean' : 'NOT CHECKED, no floor found to stand on')}`);
} }
console.warn = silent; if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
process.exit(0);
