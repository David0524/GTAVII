/**
 * Interiors.update keeps the ranked list of wanted units while the player stands still, and ranks the queue only when it
 * holds something. The list, and the build queue it feeds, must be what the original per-frame code made (real index).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { streamRank, WantList } from '../src/interiors/runtime/locate';
import { Interiors } from '../src/interiors/runtime/Interiors';
import { Rng } from '../src/gameplay/core/rng';

const STREAM_IN = 30, MAX_LIVE = 24;
const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined);
const ckey = (i: number, j: number) => (i + 512) * 1024 + (j + 512);
const fill = () => {
  const m = new Map<number, any[]>();
  for (const b of idx.buildings) for (const u of b.units) { const k = ckey(Math.floor((u.ox + u.ux * u.door.t) / 200), Math.floor((u.oz + u.uz * u.door.t) / 200)); (m.get(k) ?? m.set(k, []).get(k)!).push({ b, u }); }
  return m;
};
/** the original ranking, verbatim */
function reference(byChunk: Map<number, any[]>, player: { x: number; y: number; z: number }) {
  const ci = Math.floor(player.x / 200), cj = Math.floor(player.z / 200);
  const want: { id: string; d: number }[] = [];
  for (let a = ci - 1; a <= ci + 1; a++) for (let c = cj - 1; c <= cj + 1; c++) for (const { b, u } of byChunk.get(ckey(a, c)) ?? []) {
    const dx = u.ox + u.ux * u.door.t - player.x, dz = u.oz + u.uz * u.door.t - player.z;
    const d = streamRank(u, b, player, Math.hypot(dx, dz));
    if (d < STREAM_IN) want.push({ id: u.id, d });
  }
  want.sort((p, q) => p.d - q.d);
  return want;
}
const doors = idx.buildings.flatMap((b) => b.units.map((u) => ({ x: u.ox + u.ux * u.door.t, y: u.y, z: u.oz + u.uz * u.door.t })));
/** a player who walks, stops, climbs, and is put down elsewhere; one object, moved in place as the engine's is */
function walker(seed: number) {
  const rng = new Rng(seed), p = { x: 0, y: 0, z: 0 };
  return { p, rng, step() {
    const r = rng.range(0, 1);
    if (r < 0.03) Object.assign(p, doors[Math.floor(rng.range(0, doors.length))]);
    else if (r < 0.45) { p.x += rng.range(-1, 1); p.z += rng.range(-1, 1); }
    else if (r < 0.5) p.y += rng.range(-4, 6);
    else if (r < 0.502) p.x = NaN;
    if (Number.isNaN(p.x) && rng.chance(0.5)) p.x = 0;
  } };
}

test('the wanted list equals a fresh ranking on every frame of a walk, and is kept only while standing still', () => {
  const m = fill(), w = walker(2), list = new WantList((i, j) => m.get(ckey(i, j)), STREAM_IN); let same = 0, some = 0, last: unknown = null;
  for (let f = 0; f < 6000; f++) { w.step(); const got = list.at(w.p); assert.deepStrictEqual(got, reference(m, w.p), `frame ${f}`); if (got === last) same++; if (got.length) some++; last = got; }
  assert.ok(same > 1500 && some > 3000, `${same} kept, ${some} non-empty`);
});

test('units that arrive after the first update (index before chunks) are seen by a player who never moved', () => {
  const m = new Map<number, any[]>(), list = new WantList((i, j) => m.get(ckey(i, j)), STREAM_IN), p = { ...doors[100] };
  assert.equal(list.at(p).length, 0);
  for (const [k, v] of fill()) m.set(k, v);
  list.reset(); assert.deepStrictEqual(list.at(p), reference(m, p)); assert.ok(list.at(p).length > 0);
});

test('Interiors.update: the build queue matches the original, frame by frame, with workers, unloads and ensured units', () => {
  const byChunk = fill(), w = walker(9), rng = w.rng, ids = idx.buildings.flatMap((b) => b.units.map((u) => u.id));
  const units = new Map(idx.buildings.flatMap((b) => b.units.map((u) => [u.id, u] as const)));
  let atPump: string[] = [];
  const I = Object.assign(Object.create(Interiors.prototype), {
    index: idx, byChunk, wanted: new WantList((i, j) => byChunk.get(ckey(i, j)), STREAM_IN), live: new Map(), pending: new Map(), queue: [] as string[], ensured: new Map(), cardJobs: new Map(), picWaits: new Map(), picLoads: 0, stats: {}, camera: null,
    pump() { atPump = [...this.queue]; }, inside: () => null, insideBox: () => false, tickInterior() {}, unload(L: any) { this.live.delete(L.id); },
  });
  let busy = 0;
  for (let f = 0; f < 5000; f++) {
    w.step();
    // a cutscene asks for a unit somewhere else; now and then its minute is up
    if (rng.chance(0.02)) { const id = ids[Math.floor(rng.range(0, ids.length))]; I.ensured.set(id, performance.now() + (rng.chance(0.3) ? -1 : 60000)); if (!I.live.has(id) && !I.pending.has(id) && !I.queue.includes(id)) I.queue.unshift(id); }
    if (rng.chance(0.02)) I.ensured.clear();
    // the original block, on copies
    let queue = [...I.queue]; const ensured = new Map<string, number>(I.ensured), want = reference(byChunk, w.p), now = performance.now();
    for (const x of want.slice(0, MAX_LIVE)) if (!I.live.has(x.id) && !I.pending.has(x.id) && !queue.includes(x.id)) queue.push(x.id);
    for (const [id, until] of ensured) if (until < now) ensured.delete(id);
    const rank = new Map<string, number>(); for (const x of want) rank.set(x.id, x.d);
    for (const id of ensured.keys()) if (!I.live.has(id)) rank.set(id, -1);
    queue = queue.filter((id) => rank.has(id)).sort((p, q) => rank.get(p)! - rank.get(q)!);
    I.update(1 / 60, w.p, { minutes: 720, date: '' });
    assert.deepStrictEqual(atPump, queue, `frame ${f}`); assert.deepStrictEqual([...I.ensured.keys()], [...ensured.keys()]);
    if (queue.length) busy++;
    // the workers take the front of the queue, and hand back a unit a while later
    if (I.queue.length && rng.chance(0.4)) I.pending.set(I.queue.shift(), {});
    if (I.pending.size && rng.chance(0.4)) { const id = [...I.pending.keys()][0]; I.pending.delete(id); I.live.set(id, { id, unit: units.get(id) }); }
  }
  assert.ok(busy > 500 && busy < 4900, `the queue was busy for ${busy} frames`);
});
