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
test('a part both changed stops it, and so do walls here with wall shadows there', () => {
  assert.throws(() => mergeTile(tile, edit(tile, 'GRND'), edit(tile, 'GRND', 9)), /GRND/); assert.throws(() => mergeTile(tile, edit(tile, 'WAO '), edit(tile, 'BLDG')), /BLDG/);
});
test('lists: ours in its order, less what went, plus what came; a second time changes nothing', () => {
  const r = mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], [4.5, 3, 2, 1, 3]); assert.deepEqual(r.list, [4.5, 1, 3, 5, 5]); assert.deepEqual(r.kept, ['4']); // 3 once fewer
  assert.deepEqual(mergeList([1, 2, 3, 3, 4], [1, 3, 5, 5], r.list).list.filter((v) => v === 5), [5, 5]);
  const n: string[] = []; assert.deepEqual(mergeJson({ a: [1], b: 1 }, { a: [1, 2], b: 1 }, { a: [0, 1], b: 3 }, 'x', n), { a: [0, 1, 2], b: 3 }); assert.throws(() => mergeJson({ b: 1 }, { b: 2 }, { b: 3 }, 'x', n), /x\.b/);
});
