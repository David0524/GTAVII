/**
 * Who stands where, without pictures: the crowd's own choice of people (src/characters/crowd/casting.ts, CrowdRenderer's rules) run over
 * real rooms and real streets.
 *   npx tsx tools/crowd/castcheck.ts [--people 90] [--rooms 50] [--spots 20]
 * Fails on (oversight, 24 Dec): a job's clothes on anyone else; more than two repeats among the 20 nearest people in view, or a repeat within 3 m;
 * a workplace whose people do not fit the work. Also prints the ages and the grey hair against the 1970 census.
 */
import fs from 'node:fs';
import path from 'node:path';
import { adultTrade, atDeuce, facesSoon, fitsAdultPlace, castStreet, streetMix, sameSide, castRoom, farthest, partOf, roomRole, wearOf, twinsSoon, type Look, type Placed } from '../../src/characters/crowd/casting';
import { KIND, writtenPerson } from '../../src/characters/persons';
import { occupantClass } from '../../src/characters/wardrobe/outfit';
let hour = 12.5;
import { generateAppearance } from '../../src/characters/body/appearance';
import { report, worn, type Worn } from './wear';
import { dyesOf } from '../../src/characters/wardrobe/dye';
import { generateOutfit } from '../../src/characters/wardrobe/outfit';
import { hash2 } from '../../src/characters/util/rng';
import { decodeIndex, type WireIndex } from '../../src/interiors/indexFormat';
import { buildInterior } from '../../src/interiors/build';
import { readChunk } from '../../src/shared/chunkFormat';
import { Simulation } from '../../src/sim/index';
import { setTerrainData } from '../../src/shared/terrain.ts';

const args = process.argv.slice(2), num = (k: string, d: number) => (args.includes(k) ? +args[args.indexOf(k) + 1] : d), ROOT = path.resolve(import.meta.dirname, '../..');
type P = Look & { i: number };
const file = JSON.parse(fs.readFileSync(args.includes('--pool') ? args[args.indexOf('--pool') + 1] : path.join(ROOT, 'public/characters/crowd/pool.json'), 'utf8')) as { people: P[] };
const pool: P[] = [...file.people.filter((p) => !p.job).slice(0, num('--people', 120)), ...file.people.filter((p) => p.job)], street = pool.map((p, i) => (p.job ? -1 : i)).filter((i) => i >= 0);
const FAMILY_JOB: [RegExp, string][] = [[/cop|police|patrol/, 'npc.beat_cop'], [/vendor|grocer|flower_seller|news_vendor|shoeshine|peddler|monte_dealer/, 'npc.cart_vendor'], [/handcart|garment|worker|delivery/, 'npc.worker_handcart']];
export interface Someone { vx?: number; vz?: number; id: number; archetype: string; variant: number; x: number; y: number; z: number }
/** as CrowdRenderer.wantedTemplate. null: a class in uniform (nurse, usher ...), who has bodies of their own; -1: a written person */
export function choose(a: Someone, placed: Iterable<Placed>): number | null {
  if (writtenPerson(a.archetype)) return -1;
  const role = roomRole(a.archetype); if (role && occupantClass(a.archetype)) return null;
  const job = (j?: string) => (j ? pool.map((p, i) => (p.job === j ? i : -1)).filter((i) => i >= 0) : []);
  let ids = job(a.archetype); if (!ids.length && !role) ids = job(/night_worker|strip_worker/.test(a.archetype) ? undefined : FAMILY_JOB.find(([re]) => re.test(a.archetype))?.[1]);
  if (!ids.length) ids = role ? castRoom(role, a.variant, pool) : street;
  let wide: number[] | undefined; if (!role && /^(npc\.)?(commuter|gc_commuter|shopper|loiterer)$/.test(a.archetype)) { wide = ids; ids = castStreet(ids, a.variant, pool, streetMix(a.x, a.z, hour)); }
  const k = KIND[a.archetype.replace(/^npc\./, '')]; if (k) { const f = ids.filter((i) => (k.sex === undefined || (pool[i].sex >= 0.5 ? 1 : 0) === k.sex) && pool[i].age >= k.age[0] && pool[i].age <= k.age[1]); if (f.length) ids = f; }
  if (!pool[ids[0]]?.job && (adultTrade(a.archetype) || atDeuce(a.x, a.z))) { const fit = (l: number[]) => l.filter((i) => fitsAdultPlace(pool[i])), f = fit(ids); wide = wide && fit(wide); ids = f.length ? f : fit(street); } // (bars on the way are not known here)
  return farthest(ids, hash2(a.variant, 0x51) % ids.length, a.x, a.y, a.z, placed, (i) => pool[i]?.headId, a.vx, a.vz, wide);
}
/** two people with one scanned face in one view, both near enough to be read: under 12 m, under 25 m from the camera; the pairs, and in how many views */
const faces = { views: 0, near: 0, nearViews: 0, mid: 0, midViews: 0, ex: [] as string[] };
const bad: string[] = [], seen: P[] = [];
function look(where: string, people: (Someone & { who: P })[], cam: { x: number; z: number; dx: number; dz: number }, uniforms = true) {
  const near = people.map((p) => ({ p, d: Math.hypot(p.x - cam.x, p.z - cam.z), f: (p.x - cam.x) * cam.dx + (p.z - cam.z) * cam.dz })).filter((q) => q.f > 0.35 * q.d).sort((a, b) => a.d - b.d).slice(0, 20).map((q) => q.p);
  const plain = near.filter((p) => !p.who.job), rep = plain.length - new Set(plain.map((p) => p.who.i)).size; if (rep > 2) bad.push(`${where}: ${rep} repeats among ${near.length}`);
  for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) if (near[a].who.i === near[b].who.i && Math.hypot(near[a].x - near[b].x, near[a].z - near[b].z) < 3 && Math.abs(near[a].y - near[b].y) < 2.6) bad.push(`${where}: ${near[a].who.i} twice, ${Math.hypot(near[a].x - near[b].x, near[a].z - near[b].z).toFixed(1)} m apart (${near[a].archetype}, ${near[b].archetype})`);
  { const q = people.map((p) => ({ p, d: Math.hypot(p.x - cam.x, p.z - cam.z), f: (p.x - cam.x) * cam.dx + (p.z - cam.z) * cam.dz })).filter((v) => v.f > 0.7 * v.d && v.d < 25 && v.p.who.headId); let n = 0, m = 0; for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) if (q[a].p.who.headId === q[b].p.who.headId) { m++; if (q[a].d < 12 && q[b].d < 12) { n++; faces.ex.push(`${where}: ${q[a].p.who.headId} ${q[a].d.toFixed(0)} and ${q[b].d.toFixed(0)} m`); } } if (where.startsWith('street')) { faces.views++; faces.near += n; faces.nearViews += +(n > 0); faces.mid += m; faces.midViews += +(m > 0); } }
  if (uniforms) for (const p of near) if (p.who.job && p.who.job !== p.archetype && !FAMILY_JOB.some(([re, j]) => j === p.who.job && re.test(p.archetype) && !roomRole(p.archetype))) bad.push(`${where}: ${p.archetype} in the clothes of ${p.who.job}`);
  return near.length;
}
// --- rooms: every place with a role filled at once (the fullest hour), those with the most people first
const STORY = /^(resident_(?!lobby|guest|tenant)|nick|marcus|marjorie|lisle|kallis|gus|whitlock|the_|screening_|vehicle|child|night_photo)/;
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')) as WireIndex, () => undefined), rooms: { id: string; at: Someone[] }[] = [];
for (const b of idx.buildings) for (const unit of b.units) {
  if (rooms.length >= num('--build', 400)) break;
  try {
    const buf = fs.readFileSync(path.join(ROOT, `public/data/chunks/${b.i}_${b.j}.bin`)), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer).buildings.find((x) => x.id === b.id), ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
    const out = buildInterior({ unit, building: b, quality: 'low', ring, street: '' } as never) as unknown as { slots?: { role: string; x: number; y: number; z: number }[] };
    const at = (out.slots ?? []).filter((s) => !STORY.test(s.role)).map((s, k) => ({ id: k, archetype: /^staff_(desk_sergeant|officer_desk|holding_guard|property_clerk)$/.test(s.role) ? 'npc.beat_cop' : `npc.occupant.${s.role}`, variant: hash2(k + 1, hash2(rooms.length, 77)) & 0xffffff, x: s.x, y: s.y, z: s.z }));
    if (at.length >= 3) rooms.push({ id: unit.id, at });
  } catch { /* a unit this tree cannot build */ }
}
rooms.sort((a, b) => b.at.length - a.at.length); const kinds = new Map<string, number>(), pick = rooms.filter((r) => { const k = r.id.replace(/[\d_.:-]+$/, ''), n = kinds.get(k) ?? 0; kinds.set(k, n + 1); return n < 6; }).slice(0, num('--rooms', 50));
// the sewing floor as interiors 2 fills it, if this tree's lofts have no sewing places yet
if (!pick.some((r) => r.at.some((a) => /garment|sew/.test(a.archetype)))) pick.push({ id: 'loft (made up: 5 rows of 8 machines)', at: Array.from({ length: 40 }, (_, k) => ({ id: k, archetype: 'npc.occupant.garment_worker', variant: hash2(k + 1, 4242) & 0xffffff, x: (k % 8) * 1.5, y: 0, z: Math.floor(k / 8) * 2.4 })) });
let views = 0;
for (const r of pick) {
  const placed: Placed[] = [], here: (Someone & { who: P })[] = [];
  for (const a of r.at) { const i = choose(a, placed); if (i === null || i < 0) continue; placed.push({ x: a.x, y: a.y, z: a.z, want: i }); here.push({ ...a, who: pool[i] }); }
  for (const p of here) { const role = roomRole(p.archetype); if (!role) continue; const part = partOf(role); if (part.women === 0 && p.who.sex < 0.5 || part.women === 1 && p.who.sex >= 0.5) bad.push(`${r.id}: ${role} is the wrong sex`); if (p.who.age < part.age[0] || p.who.age > part.age[1]) bad.push(`${r.id}: ${role} aged ${p.who.age}`); if ((part.no ?? []).some((k) => wearOf(p.who)[k])) bad.push(`${r.id}: ${role} dressed as ${JSON.stringify(wearOf(p.who))}`); }
  const sew = here.filter((p) => /garment|sew/.test(p.archetype)); if (sew.length > 12) { const w = sew.filter((p) => p.who.sex < 0.5).length / sew.length, m = sew.map((p) => generateAppearance(p.who.seed).skin.melanin); console.log(`${r.id}: ${sew.length} at the machines, ${(w * 100).toFixed(0)}% women, ages ${Math.min(...sew.map((p) => p.who.age))}-${Math.max(...sew.map((p) => p.who.age))}, ${new Set(sew.map((p) => p.who.i)).size} different people, skin light/middle/dark ${[[0, 0.35], [0.35, 0.6], [0.6, 2]].map(([a, b]) => m.filter((q) => q >= a && q < b).length).join('/')}`); if (w < 0.65) bad.push(`${r.id}: only ${(w * 100).toFixed(0)}% women`); }
  const floors = [...new Set(here.map((p) => Math.round(p.y / 2.6)))]; for (const f of floors) { const on = here.filter((p) => Math.round(p.y / 2.6) === f), cx = on.reduce((t, p) => t + p.x, 0) / on.length, cz = on.reduce((t, p) => t + p.z, 0) / on.length; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, R = Math.max(...on.map((p) => Math.hypot(p.x - cx, p.z - cz))) + 1; look(r.id, on, { x: cx - Math.sin(a) * R, z: cz - Math.cos(a) * R, dx: Math.sin(a), dz: Math.cos(a) }); views++; } }
}
console.log(`${pick.length} rooms, ${views} views`);
// --- streets: the simulation at noon and at rush hour; people keep who they are, those out of view part (partTwins)
const DATA = path.join(ROOT, 'public/data'), fetchBinary = async (u: string) => { const b = fs.readFileSync(path.join(DATA, u.replace(/^.*data\//, ''))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
setTerrainData((await fetchBinary('terrain.bin')) as never);
const spots: [number, number][] = process.env.AT ? [process.env.AT.split(',').map(Number) as [number, number]] : args.includes('--offices') ? [[300, -1400], [134, -1230], [430, -1600], [220, -1700], [40, -1560], [170, -120], [2, -14], [-560, -1600]] : [[2, -14], [-7, -31], [62, -92], [-29, -42], [-10, -60], [40, -40], [-60, -10], [90, -20], [-120, -40], [20, -160]], want: { t: number; x: number; z: number }[] = (process.env.HOURS ? process.env.HOURS.split(",").map(Number) : [12.5, 17.5, 21.5]).flatMap((t) => spots.map(([x, z]) => ({ t, x, z }))).slice(0, num('--spots', 30));
let street20 = 0, pairs = 0, pairs25 = 0, side = 0;
const MIX = new Map<string, Worn[]>();
for (const s of want) {
  hour = s.t;
  const sim = new Simulation({ seed: 1974 + Math.round(s.x), maxVehicles: 60, maxPeds: 400, fetchBinary } as never) as unknown as { load(): Promise<void>; setClock(m: number): void; update(dt: number, cam: unknown): void; peds: (Someone & { state: string })[] }; await sim.load(); sim.setClock(s.t * 60);
  const last = new Map<number, [number, number]>(), log = new Map<number, string>(), who = new Map<number, Placed>(), cam = { x: s.x, z: s.z };
  for (let f = 0; f < 30 * 20; f++) { sim.update(1 / 20, { ...cam, y: 1.7, dx: 0, dz: -1 } as never); if (f % 4) continue; const live = new Set<number>(); for (const p of sim.peds) { const l = last.get(p.id); const go = p as unknown as { yaw: number; speed: number }; p.vx = l ? (p.x - l[0]) / 0.2 : -Math.sin(go.yaw) * go.speed; p.vz = l ? (p.z - l[1]) / 0.2 : -Math.cos(go.yaw) * go.speed; last.set(p.id, [p.x, p.z]); } for (const p of [...sim.peds].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))) { live.add(p.id); const q = who.get(p.id); if (q) { q.vx = p.vx; q.vz = p.vz; q.x = p.x; q.z = p.z; q.y = p.y ?? 0; /* (at 0 everybody uptown was on another storey than the next one) */ } else { const i = choose(p, who.values()); if (i !== null) { let d = Infinity; for (const o of who.values()) if (o.want === i) d = Math.min(d, Math.hypot(o.x - p.x, o.z - p.z)); log.set(p.id, `f${f} copy at ${d.toFixed(0)} from ${p.x.toFixed(0)},${p.z.toFixed(0)}`); who.set(p.id, { x: p.x, y: p.y ?? 0, z: p.z, want: i, vx: p.vx, vz: p.vz }); } } } for (const id of who.keys()) if (!live.has(id)) who.delete(id);
    // (partTwins: nobody looks at those behind the camera or in the far ring)
    let n = 0; for (const p of sim.peds) { const q = who.get(p.id); if (!q || q.want < 0 || n >= 4 || (p.z - s.z < 2 && Math.hypot(p.x - s.x, p.z - s.z) < 54) || (f / 4 + p.id) % 15) continue; for (const [id, o] of who) if (id !== p.id && o.want >= 0 && (o.want === q.want ? twinsSoon : pool[q.want].headId && pool[o.want].headId === pool[q.want].headId ? facesSoon : () => false)(o.x - p.x, o.z - p.z, (o.vx ?? 0) - (p.vx ?? 0), (o.vz ?? 0) - (p.vz ?? 0))) { who.delete(p.id); const i = choose(p, who.values()); { let d = Infinity; for (const o of who.values()) if (o.want === i) d = Math.min(d, Math.hypot(o.x - p.x, o.z - p.z)); log.set(p.id, `f${f} parted, copy at ${d.toFixed(0)} from ${p.x.toFixed(0)},${p.z.toFixed(0)}`); } who.set(p.id, { ...q, want: i ?? q.want }); n++; break; } } }
  if (process.env.PAIR) for (const p of sim.peds) for (const q of sim.peds) if (p.id < q.id && who.get(p.id)?.want === who.get(q.id)?.want && who.get(p.id)!.want >= 0 && Math.hypot(p.x - q.x, p.z - q.z) < +(process.env.PAIR ?? 6)) console.log('PAIR', p.id, p.archetype, p.state, q.id, q.archetype, q.state, p.x.toFixed(1), p.z.toFixed(1), log.get(p.id), log.get(q.id));
  { const l = sim.peds.filter((p) => (who.get(p.id)?.want ?? -1) >= 0 && !pool[who.get(p.id)!.want].job && Math.hypot(p.x - s.x, p.z - s.z) < 40); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (who.get(l[a].id)!.want === who.get(l[b].id)!.want) { const d = Math.hypot(l[a].x - l[b].x, l[a].z - l[b].z); if (d < 25) pairs25++; if (d < 10) pairs++; if (d < 80 && sameSide(l[a].x - l[b].x, l[a].z - l[b].z)) side++; } }
  const all = sim.peds.filter((p) => (who.get(p.id)?.want ?? -1) >= 0).map((p) => ({ ...p, y: 0, who: pool[who.get(p.id)!.want] })); for (const p of all) seen.push(p.who);
  { const copies = new Map<number, number>(), key = `${{ office: 'office blocks', evening: 'theaters', deuce: 'W 42nd', street: 'elsewhere' }[streetMix(s.x, s.z, s.t)]} at ${s.t}`, l = MIX.get(key) ?? []; for (const p of all) { if (p.who.job || Math.hypot(p.x - s.x, p.z - s.z) > 60) continue; const c = copies.get(p.who.i) ?? 0; copies.set(p.who.i, c + 1); const d = c ? dyesOf(generateOutfit(p.who.seed ^ 0x5bd1e995, { sex: p.who.sex, age: p.who.age, archetype: p.who.archetype }), p.who.seed, p.who.sex < 0.5)[c - 1] : null; l.push(worn(p.who, d)); } MIX.set(key, l); }
  for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) street20 = Math.max(street20, look(`street ${s.x},${s.z} at ${s.t}`, all, { ...cam, dx, dz }));
}
for (const [k, l] of MIX) report(k, l);
console.log(`the same person twice within 40 m of the camera: ${(pairs25 / want.length).toFixed(1)} pairs a spot under 25 m apart, ${(pairs / want.length).toFixed(1)} under 10 m, ${(side / want.length).toFixed(1)} on the same side of a street within 80 m`);
console.log(`one face twice in a view: under 12 m ${faces.near} pairs in ${faces.nearViews} of ${faces.views} street views, under 25 m ${faces.mid} pairs in ${faces.midViews}`); for (const e of faces.ex.slice(0, 12)) console.log('  ', e);
console.log(`${want.length} street spots, up to ${street20} people looked at in a view, ${seen.length} people`);
const share = (l: P[], a: number, b: number) => `${((100 * l.filter((p) => p.age >= a && p.age <= b).length) / l.length).toFixed(0)}%`, grey = (l: P[]) => `${((100 * l.filter((p) => generateAppearance(p.seed).hair.grey > 0.4).length) / l.length).toFixed(0)}%`;
for (const [n, l] of [['pool', pool.filter((p) => !p.job)], ['street', seen]] as const) if (l.length) console.log(n, 'ages 25-34, 35-44, 45-54, 55-64, 65+:', [[25, 34], [35, 44], [45, 54], [55, 64], [65, 120]].map(([a, b]) => share(l as P[], a, b)).join(' '), '| grey', grey(l as P[]));
console.log(bad.length ? `FAIL ${bad.length}\n  ${[...new Set(bad)].slice(0, 40).join('\n  ')}` : 'ok'); process.exit(bad.length ? 1 : 0);
