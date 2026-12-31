import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readChunk } from '../src/shared/chunkFormat';
import { Wall, WALL_COLORS, packCondition } from '../src/shared/wallKinds';
import { baseOf, wallOf, idsIn } from '../tools/pipeline/massing/walls';
import { parts } from '../tools/pipeline/massing/tileParts';

test('the words of a record say what a white, gray or brown wall is made of', () => {
  assert.equal(wallOf('white', 'White terracotta loft, brick side walls'), Wall.PaleStone);
  assert.equal(wallOf('white', 'White brick apartment block with a stone base'), Wall.WhiteBrick);
  assert.equal(wallOf('gray', 'Gray stone front with carved piers'), Wall.GrayStone);
  assert.equal(wallOf('gray', 'Light gray-cream brick front, flat parapet'), Wall.GrayBrick);
  assert.equal(wallOf('brown', 'Brownstone house, high stoop'), Wall.Brownstone);
  assert.equal(wallOf('brown', 'Dark brown brick tower'), Wall.BrownBrick);
  assert.equal(wallOf('dark', 'Dark front'), Wall.None);
});
test('a pale stone base is read with its floors, and only under brick', () => {
  assert.equal(baseOf(Wall.BrownBrick, 'Brown brick tower on a light stone base of about three storeys with wide windows'), 3);
  assert.equal(baseOf(Wall.TanBrick, 'Tan brick over a pale stone base'), 2);
  assert.equal(baseOf(Wall.PaleStone, 'Limestone on a gray stone base of two storeys'), 0);
  assert.equal(baseOf(Wall.RedBrick, 'Red brick, dark metal shop base'), 0);
});
test('condition, kind and base come back out of the one number the shader gets', () => {
  for (const cond of [0, 4]) for (let kind = 0; kind <= Wall.Metal; kind++) for (const base of [0, 6]) { const p = packCondition(cond, { kind, base }); assert.deepEqual([p % 8, Math.floor(p / 8) % 16, Math.floor(p / 128)], [cond, kind, base]); }
  assert.equal(packCondition(3), 3);
});
test('the tiles say the same as walls.json, and every kind has a color', () => {
  const table = JSON.parse(fs.readFileSync('tools/pipeline/massing/walls/recorded.json', 'utf8')).walls as Record<string, [number, number]>, dir = 'public/data/chunks'; let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.bin'))) {
    const b = fs.readFileSync(path.join(dir, f)), c = readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    assert.deepEqual(idsIn(parts(b).get('BLDG')!), c.buildings.map((h) => h.id));
    for (const h of c.buildings) { assert.deepEqual(h.wall && [h.wall.kind, h.wall.base], table[h.id], `house ${h.id} in ${f}: run npm run data:walls`); if (h.wall) { n++; assert.ok(WALL_COLORS[h.wall.kind]); } }
  }
  assert.ok(n > 1400, `${n} houses with a wall`);
});
