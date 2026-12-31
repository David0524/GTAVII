/** The engine's new buildings go into another tree's city files part by part (tools/pipeline/massing/graft.ts). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join, mergeJson, mergeList, mergeTile, parts, houses, type Parts } from '../tools/pipeline/massing/graft';

const tile = fs.readFileSync('public/data/chunks/0_0.bin'), edit = (b: Buffer, tag: string, f = 7) => { const m: Parts = new Map(parts(b)), p = Buffer.from(m.get(tag)!); p[p.length - 1] ^= f; m.set(tag, p); return join(m); };
test('a tile taken apart and joined is the same file', () => { for (const f of fs.readdirSync('public/data/chunks')) { const b = fs.readFileSync(`public/data/chunks/${f}`); assert.ok(join(parts(b)).equals(b), f); } });
test('buildings from the engine, ground from this tree', () => {
  const engine = edit(edit(tile, 'BLDG'), 'DOOR'), ours = edit(tile, 'GRND'), m = parts(mergeTile(tile, engine, ours));
  assert.ok(m.get('BLDG')!.equals(parts(engine).get('BLDG')!)); assert.ok(m.get('DOOR')!.equals(parts(engine).get('DOOR')!)); assert.ok(m.get('GRND')!.equals(parts(ours).get('GRND')!));
  assert.ok(mergeTile(tile, engine, mergeTile(tile, engine, ours)).equals(mergeTile(tile, engine, ours)), 'a second time changes nothing');
});
test('houses changed on both sides: each keeps its own, the same house stops it', () => {
  const head = (n: number, v: number) => { const m: Parts = new Map(parts(tile)), p = Buffer.from(m.get('BLDG')!), id = [...houses(p).keys()][n]; houses(p).get(id)!.writeUInt16LE(v, 10); m.set('BLDG', p); return { id, tile: join(m) }; };
  const e = head(0, 111), o = head(1, 222), h = houses(parts(mergeTile(tile, e.tile, o.tile)).get('BLDG')!);
  assert.equal(h.get(e.id)!.readUInt16LE(10), 111); assert.equal(h.get(o.id)!.readUInt16LE(10), 222); assert.equal(h.size, houses(parts(tile).get('BLDG')!).size);
  assert.throws(() => mergeTile(tile, head(0, 111).tile, head(0, 222).tile), /BLDG/);
});
test('the engine a height, this tree an outline; and wall shadows changed at two houses', () => {
  const p0 = parts(tile), B = p0.get('BLDG')!, H = [...houses(B).values()], swap = (k: number, f: (b: Buffer) => Buffer) => join(new Map(p0).set('BLDG', Buffer.concat([B.subarray(0, 4), ...H.map((h, i) => (i === k ? f(Buffer.from(h)) : h))])));
  const e = swap(0, (b) => { b.writeUInt16LE(123, 10); return b; }), o = swap(1, (b) => { b.writeInt16LE(b.readInt16LE(18) + 5, 18); return b; }), m = [...houses(parts(mergeTile(tile, e, o)).get('BLDG')!).values()];
  assert.equal(m[0].readUInt16LE(10), 123); assert.equal(m[1].readInt16LE(18), H[1].readInt16LE(18) + 5);
  const W = p0.get('WAO ')!, wao = (at: number, v: number) => { const w = Buffer.from(W); w[at] = v; return join(new Map(p0).set('WAO ', w)); }, last = W.length - 1, a = (W[4] + 9) & 255, z = (W[last] + 9) & 255, w = parts(mergeTile(tile, wao(4, a), wao(last, z))).get('WAO ')!;
  assert.deepEqual([w[4], w[last]], [a, z]); // both gave the same corner another shadow (each saw other neighbors go): the engine's stands
  assert.equal(parts(mergeTile(tile, wao(4, a), wao(4, (a + 1) & 255))).get('WAO ')![4], a);
});
test('a part both changed stops it, and so does a house both changed', () => {
  assert.throws(() => mergeTile(tile, edit(tile, 'GRND'), edit(tile, 'GRND', 9)), /GRND/); 
  const p0 = parts(tile), B = p0.get('BLDG')!, H = [...houses(B).values()], high = (dm: number) => join(new Map(p0).set('BLDG', Buffer.concat([B.subarray(0, 4), ...H.map((h, i) => { const c = Buffer.from(h); if (!i) c.writeUInt16LE(dm, 10); return c; })])));
  assert.throws(() => mergeTile(tile, high(101), high(102)), /BLDG/);
});
test('here a house went, there another: both are gone, with their shadows, doors and walls, and the rest is as it was', () => {
  const p0 = parts(tile), ids = [...houses(p0.get('BLDG')!).keys()], without = (gone: number[]) => { const p = new Map(p0), B = p0.get('BLDG')!, W = p0.get('WAO ')!, keep = [...houses(B)].filter(([id]) => !gone.includes(id)), n = (k: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(k); return b; }, ao: Buffer[] = []; let at = 4;
    for (const [id, h] of houses(B)) { let c = 0; for (let r = h.readUInt16LE(14), q = 16; r > 0; r--) { c += 2 * h.readUInt16LE(q); q += 2 + 4 * h.readUInt16LE(q); } if (!gone.includes(id)) ao.push(W.subarray(at, at + c)); at += c; }
    p.set('BLDG', Buffer.concat([n(keep.length), ...keep.map((k) => k[1])])); p.set('WAO ', Buffer.concat([n(keep.length), ...ao]));
    for (const [t, s] of [['DOOR', 16], ['WALL', 8]] as const) { const D = p0.get(t); if (!D) continue; const l: Buffer[] = []; for (let q = 4; q < D.length; q += s) if (!gone.includes(D.readUInt32LE(q))) l.push(D.subarray(q, q + s)); p.set(t, Buffer.concat([n(l.length), ...l])); } return join(p); };
  const m = parts(mergeTile(tile, without([ids[0]]), without([ids[2]]))), want = parts(without([ids[0], ids[2]])); for (const t of ['BLDG', 'WAO ']) assert.ok(m.get(t)!.equals(want.get(t)!), t);
  for (const t of ['DOOR', 'WALL']) if (want.has(t)) assert.deepEqual(m.get(t)!.length, want.get(t)!.length, t);
});
test('lists: ours in its order, less what went, plus what came; a second time changes nothing', () => {
  const r = mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], [4.5, 3, 2, 1, 3]); assert.deepEqual(r.list, [4.5, 1, 3, 5, 5]); assert.deepEqual(r.kept, ['4']); // 3 once fewer
  assert.deepEqual(mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], r.list).list.filter((v) => v === 5), [5, 5]);
  const n: string[] = []; assert.deepEqual(mergeJson({ a: [1], b: 1 }, { a: [1, 2], b: 1 }, { a: [0, 1], b: 3 }, 'x', n), { a: [0, 1, 2], b: 3 }); assert.throws(() => mergeJson({ b: 1 }, { b: 2 }, { b: 3 }, 'x', n), /x\.b/);
});
test('ground changed on both sides: both get their polygon, one changed twice stops it', () => {
  const g = parts(tile).get('GRND')!, n = g.readUInt32LE(0), poly = (x: number) => { const p = Buffer.alloc(3 + 2 + 12); p[0] = 3; p.writeUInt16LE(1, 1); p.writeUInt16LE(3, 3); p.writeInt16LE(x, 5); return p; };
  const plus = (x: number) => { const m: Parts = new Map(parts(tile)), c = Buffer.concat([g, poly(x)]); c.writeUInt32LE(n + 1, 0); m.set('GRND', c); return join(m); };
  const m = parts(mergeTile(tile, plus(1), plus(2))).get('GRND')!; assert.equal(m.readUInt32LE(0), n + 2); assert.equal(m.length, g.length + 34);
  assert.throws(() => mergeTile(tile, edit(tile, 'GRND', 1), edit(tile, 'GRND', 2)), /GRND/);
});
