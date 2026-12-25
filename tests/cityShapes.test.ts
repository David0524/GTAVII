import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { readLaneGraph } from '../src/sim/laneFormat';
import { convert, grew, type File } from '../tools/pipeline/massing/research';
import { inRing, storySpots, wallDist } from '../tools/pipeline/massing/spots';

type P = [number, number];
const buf = (f: string) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

interface B { id: number; rings: P[][]; min: number; top: number; bb: number[] }
const all: B[] = [], doors: { id: number; x: number; z: number; yaw: number }[] = [], grid = new Map<string, B[]>();
for (const f of readdirSync('public/data/chunks')) {
  const [i, j] = f.replace('.bin', '').split('_').map(Number), ox = (i + 0.5) * 200, oz = (j + 0.5) * 200, c = readChunk(buf(`public/data/chunks/${f}`));
  for (const b of c.buildings) {
    const rings = b.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k): P => [r[k * 2] + ox, r[k * 2 + 1] + oz])), xs = rings[0].map((p) => p[0]), zs = rings[0].map((p) => p[1]);
    const o = { id: b.id, rings, min: b.minHeight, top: b.height, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; all.push(o);
    for (let gx = Math.floor(o.bb[0] / 40); gx <= Math.floor(o.bb[2] / 40); gx++) for (let gz = Math.floor(o.bb[1] / 40); gz <= Math.floor(o.bb[3] / 40); gz++) { const k = `${gx},${gz}`; grid.set(k, [...(grid.get(k) ?? []), o]); }
  }
  for (const d of c.doors) doors.push({ id: d.buildingId, x: d.x + ox, z: d.z + oz, yaw: d.yaw });
}
/** the house whose wall stands round this point, deeper than `deep` */
const inside = (x: number, z: number, deep: number, not = -1) => (grid.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) ?? []).find((b) => b.id !== not && b.min < 2 && inRing(x, z, b.rings[0]) && !b.rings.slice(1).some((h) => inRing(x, z, h)) && wallDist(x, z, b.rings[0]) > deep);
const shapes = readdirSync('tools/pipeline/massing').filter((n) => n.endsWith('.json')).flatMap((n) => (JSON.parse(readFileSync(`tools/pipeline/massing/${n}`, 'utf8')) as { buildings: { building: number; waits?: string; remove?: boolean; parts?: { top: number }[]; top?: number }[] }).buildings).filter((e) => !e.waits);

test('every shape is in the city as given, and what is gone is gone', () => {
  const ids = new Map(all.map((b) => [b.id, b])); assert.equal(ids.size, all.length, 'no id twice');
  for (const e of shapes) { const b = ids.get(e.building); if (e.remove) { assert.equal(b, undefined, `${e.building} still stands`); continue; } if (b && e.parts?.length === 1) assert.ok(Math.abs(b.top - e.parts[0].top) < 0.11, `${e.building}: ${b.top}, not ${e.parts[0].top}`); }
});
test('no cab route or sidewalk path runs into a house', () => {
  const g = readLaneGraph(buf('public/data/lanes.bin')) as unknown as { links: { pts: Float32Array }[]; walkEdges: { pts: Float32Array }[] }, bad: string[] = [];
  for (const [what, list, deep] of [['lane', g.links, 0.3], ['walk', g.walkEdges, 0.6]] as const) list.forEach((l, k) => { for (let i = 0; i + 3 < l.pts.length; i += 2) { const [ax, az, bx, bz] = l.pts.subarray(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); for (let s = 0; s <= n; s++) { const b = inside(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n, deep); if (b) { bad.push(`${what} ${k} in ${b.id}`); return; } } } });
  assert.deepEqual([...new Set(bad)].filter((s) => shapes.some((e) => s.endsWith(` ${e.building}`))), []); console.log(`# routes that ran into an untouched house before: ${bad.length}`);
});
test('every door of a changed house opens onto free ground', () => {
  const mine = new Set(shapes.map((e) => e.building)); const bad = doors.filter((d) => { const b = inside(d.x - Math.sin(d.yaw) * 1.2, d.z - Math.cos(d.yaw) * 1.2, 0.2, d.id); return b && (mine.has(d.id) || mine.has(b.id)); });
  assert.deepEqual(bad.map((d) => d.id), []);
});
test('no place of the story ends up in a new wall, and none that was indoors stands in the open', () => {
  // the places that were inside a house before any of this (rooms, mostly), by position
  const FILE = 'tests/fixtures/spots_indoors.json', found = new Map<string, string>(), out = new Map<string, string>();
  // (a movie house's doors and ticket booth stand up to 2.3 m back in an open porch: inside the outline, but in the open)
  const porch = (x: number, z: number, at: string) => at.includes('marquees.json') && all.some((b) => inRing(x, z, b.rings[0]) && wallDist(x, z, b.rings[0]) < 2.3);
  for (const { x, z, at } of storySpots()) { if (porch(x, z, at)) continue; const b = inside(x, z, 0.5); (b ? found : out).set(`${x},${z}`, `${at}${b ? ` in ${b.id}` : ''}`); }
  if (process.env.WRITE_SPOTS) { writeFileSync(FILE, JSON.stringify([...found.keys()].sort()) + '\n'); return; }
  const known = new Set<string>(JSON.parse(readFileSync(FILE, 'utf8')) as string[]), mine = new Set(shapes.map((e) => String(e.building)));
  assert.deepEqual([...found].filter(([k, v]) => !known.has(k) && mine.has(v.split(' in ')[1])).map(([k, v]) => `${v} (${k})`), []);
  assert.deepEqual([...out].filter(([k]) => known.has(k)).map(([k, v]) => `${v} (${k}) was indoors`), []);
});
test('no new house stands in another', () => {
  const fresh = new Set((JSON.parse(readFileSync('tools/pipeline/massing/research.json', 'utf8')) as { buildings: { building: number; parts?: unknown[] }[] }).buildings.filter((e) => e.parts).map((e) => e.building)), bad: string[] = [];
  for (const b of all) { if (!fresh.has(b.id)) continue; const share = new Map<number, number>();
    for (let x = b.bb[0] + 0.5; x < b.bb[2]; x += 1) for (let z = b.bb[1] + 0.5; z < b.bb[3]; z += 1) { if (!inRing(x, z, b.rings[0])) continue; const o = inside(x, z, 0.3, b.id); if (o) share.set(o.id, (share.get(o.id) ?? 0) + 1); }
    for (const [o, m2] of share) if (m2 > 6 && !(fresh.has(o) && o < b.id)) bad.push(`${b.id} and ${o}: ${m2} m2`); }
  assert.deepEqual(bad, []);
});
test('a group goes in whole or waits whole', () => {
  const ring: P[] = [[0, 0], [10, 0], [10, 10], [0, 0]], b = (id: number, isNew: boolean, replaces: number[], sure = true) => ({ building: id, new: isNew, replaces, heightCertain: sure, outlineCertain: true, address: `no ${id}`, built: '1908', storeys: '6 (counted)', parts: [{ id: 'body', top: 21, ring }] });
  const run = (data: File, taken: number[] = [], story: [number, string][] = []) => convert([{ side: 'east', block: '1', data }], new Set(taken), new Map(story));
  const ok = run({ buildings: [b(1, false, [1, 2]), b(900001, true, [2])] }); assert.deepEqual(ok.held, []); assert.deepEqual(ok.entries.map((e) => [e.building, e.add ? 'add' : e.remove ? 'gone' : 'shape']), [[1, 'shape'], [900001, 'add'], [2, 'gone']]); assert.equal(ok.entries[0].parts![0].floors, 6); assert.equal(ok.entries[0].parts![0].year, 1908);
  assert.equal(run({ buildings: [b(1, false, [1, 2]), b(900001, true, [2], false)] }).entries.length, 0); assert.equal(run({ buildings: [b(900001, true, [2])] }, [2]).entries.length, 0); assert.match(run({ buildings: [b(900001, true, [2])] }, [], [[2, 'interior.x']]).held[0].why, /story room/);
  assert.match(convert([{ side: 'east', block: '1', data: { buildings: [b(900001, true, [2])] } }], new Set(), new Map(), [{ x: 7, z: 3, at: 'content/a.json.b' }]).held[0].why, /places of the story in a/);
  assert.equal(grew(readFileSync('tools/pipeline/massing/research/east/GREW.md', 'utf8')).find((g) => g.building === 5619)?.top, 18.3);
});
