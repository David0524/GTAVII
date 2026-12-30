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
  assert.deepEqual([w[4], w[last]], [a, z]); assert.throws(() => mergeTile(tile, wao(4, a), wao(4, (a + 1) & 255)), /BLDG/);
});
test('a part both changed stops it, and so do walls here with wall shadows there', () => {
  assert.throws(() => mergeTile(tile, edit(tile, 'GRND'), edit(tile, 'GRND', 9)), /GRND/); assert.throws(() => mergeTile(tile, edit(tile, 'WAO '), edit(tile, 'BLDG')), /BLDG/);
});
test('lists: ours in its order, less what went, plus what came; a second time changes nothing', () => {
  const r = mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], [4.5, 3, 2, 1, 3]); assert.deepEqual(r.list, [4.5, 1, 3, 5, 5]); assert.deepEqual(r.kept, ['4']); // 3 once fewer
  assert.deepEqual(mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], r.list).list.filter((v) => v === 5), [5, 5]);
  const n: string[] = []; assert.deepEqual(mergeJson({ a: [1], b: 1 }, { a: [1, 2], b: 1 }, { a: [0, 1], b: 3 }, 'x', n), { a: [0, 1, 2], b: 3 }); assert.throws(() => mergeJson({ b: 1 }, { b: 2 }, { b: 3 }, 'x', n), /x\.b/);
});
