import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readChunk, RESHAPED } from '../src/shared/chunkFormat';
import { readLaneGraph } from '../src/sim/laneFormat';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { buildChunk, type MeshArrays } from '../src/world/meshBuilder';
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
const shapes = readdirSync('tools/pipeline/massing').filter((n) => n.endsWith('.json')).flatMap((n) => (JSON.parse(readFileSync(`tools/pipeline/massing/${n}`, 'utf8')) as { buildings: { building: number; waits?: string; remove?: boolean; roomStays?: string; parts?: { top: number }[]; top?: number }[] }).buildings).filter((e) => !e.waits);

test('every shape is in the city as given, and what is gone is gone', () => {
  const ids = new Map(all.map((b) => [b.id, b])); assert.equal(ids.size, all.length, 'no id twice');
  for (const e of shapes) { if (RESHAPED.has(e.building)) continue; /* (exteriors have a newer outline waiting for the map: chunkFormat.ts) */ const b = ids.get(e.building); if (e.remove) { assert.equal(b, undefined, `${e.building} still stands`); continue; } if (b && e.parts?.length === 1) assert.ok(Math.abs(b.top - e.parts[0].top) < 0.11, `${e.building}: ${b.top}, not ${e.parts[0].top}`); }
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
  // indoors before: in the outline a changed house had then (tools/pipeline/massing/oldOutlines.ts), so it holds for places written later too
  const under = new Set(shapes.filter((e) => e.roomStays).map((e) => String(e.building))), old = Object.entries(JSON.parse(readFileSync('tests/fixtures/old_outlines.json', 'utf8')) as Record<string, P[][]>).filter(([id]) => !under.has(id)).map(([, r]) => r), mine = new Set(shapes.map((e) => e.building)), bad: string[] = [];
  const was = (x: number, z: number, deep: number) => old.some((r) => inRing(x, z, r[0]) && !r.slice(1).some((h) => inRing(x, z, h)) && wallDist(x, z, r[0]) > deep);
  const onWall = (x: number, z: number) => (grid.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) ?? []).some((b) => b.min < 2 && wallDist(x, z, b.rings[0]) < 0.05); // a loading bay is given as the middle of its door, on the wall line
  for (const { x, z, at } of storySpots()) { const b = inside(x, z, 0.5); if (b && mine.has(b.id) && !was(x, z, 0)) bad.push(`${at} in ${b.id} (${x},${z})`); if (!b && was(x, z, 0.5) && !inside(x, z, 0) && !onWall(x, z)) bad.push(`${at} was indoors (${x},${z})`); }
  assert.deepEqual(bad, []);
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
test('walls and roof end where the new height says, near (what physics stands on) and far', () => {
  setTerrainData(buf('public/data/terrain.bin')); let n = 0; const mine = new Set(shapes.map((e) => e.building)), bad: string[] = [], oldAt = JSON.parse(readFileSync('tests/fixtures/old_outlines.json', 'utf8')) as Record<string, P[][]>;
  // the top surface over a point of a mesh (chunk-local), or null
  const top = (m: MeshArrays, x: number, z: number) => { let y: number | null = null; const p = m.position, ix = m.index; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]); if (Math.abs(d) < 1e-6) continue;
    const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / d, v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const h = u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1]; if (y === null || h > y) y = h; } return y; };
  /** a point well inside */ const mid = (r: P[]): [number, number, number] => { let best: [number, number, number] = [0, 0, 0]; const xs = r.map((q) => q[0]), zs = r.map((q) => q[1]); for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) { const x = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * i / 12, z = Math.min(...zs) + (Math.max(...zs) - Math.min(...zs)) * j / 12; if (!inRing(x, z, r)) continue; const d = wallDist(x, z, r); if (d > best[2]) best = [x, z, d]; } return best; };
  for (const f of readdirSync('public/data/chunks')) {
    const [i, j] = f.replace('.bin', '').split('_').map(Number), ox = (i + 0.5) * 200, oz = (j + 0.5) * 200, c = readChunk(buf(`public/data/chunks/${f}`));
    const gone = Object.entries(oldAt).filter(([id]) => mine.has(+id) && !all.some((b) => b.id === +id)).map(([id, r]) => ({ id: +id, at: mid(r[0]) })).filter((g) => Math.floor(g.at[0] / 200) === i && Math.floor(g.at[1] / 200) === j);
    const list = [...c.buildings.filter((b) => mine.has(b.id)).map((b) => { const m = mid(Array.from({ length: b.rings[0].length / 2 }, (_, k): P => [b.rings[0][k * 2], b.rings[0][k * 2 + 1]])); return { id: b.id, x: m[0], z: m[1], d: m[2] }; }), ...gone.map((g) => ({ id: g.id, x: g.at[0] - ox, z: g.at[1] - oz, d: g.at[2] }))];
    if (!list.length) continue; const m = buildChunk(c, 200, (x, z) => heightAt(ox + x, oz + z), ox, { oz }); assert.equal(c.i, i);
    for (const { id, x, z, d } of list) {
      if (d < 0.5) continue; const over = all.filter((b) => inRing(x + ox, z + oz, b.rings[0]) && !b.rings.slice(1).some((h) => inRing(x + ox, z + oz, h))), want = Math.max(0, ...over.map((b) => b.top));
      if (over.some((b) => !c.buildings.some((q) => q.id === b.id)) || all.some((b) => wallDist(x + ox, z + oz, b.rings[0]) < 0.3)) continue; // half in the next tile, or right on a wall line
      const base = Math.min(...(over.length ? over[0].rings[0] : [[x + ox, z + oz] as P]).map((q) => heightAt(q[0], q[1]))), far = Math.max(...(over.length ? over[0].rings[0] : [[x + ox, z + oz] as P]).map((q) => heightAt(q[0], q[1])));
      for (const [what, mesh] of [['near', m.buildings], ['far', m.buildingsLod1]] as const) { const y = top(mesh, x, z); if (y === null && (what === 'far' || !want)) continue; n++; if (y === null || y < base + want - 0.5 || y > far + want + 0.5) bad.push(`${id} ${what}: top ${y?.toFixed(1)}, height ${want} on ${base.toFixed(1)}..${far.toFixed(1)}`); }
    }
  }
  console.log(`# ${n} tops measured`); assert.deepEqual(bad, []); assert.ok(n > 300);
});

test('every house taken on request stands in the city', () => {
  const asked = JSON.parse(readFileSync('tools/pipeline/massing/asked.json', 'utf8')) as { accept: Record<string, string>; buildings: { building: number; add?: boolean; remove?: boolean }[] }, ids = new Set(all.map((b) => b.id));
  assert.deepEqual([...Object.keys(asked.accept).map(Number), ...asked.buildings.filter((b) => b.add).map((b) => b.building)].filter((id) => !ids.has(id)), [], 'a new research list may have renumbered it (30 Dec: the houses beside the Kress store went that way)');
});
