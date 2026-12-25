/** Hands on the sidewalk are rarely empty: most of the baked people hold something, it goes with their clothes, and nothing else about them changed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateOutfit } from '../src/characters/wardrobe/outfit';

const pool = (JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { seed: number; archetype: string; sex: number; age: number; job?: string }[]).filter((p) => !p.job);
const of = (p: (typeof pool)[0], archetype: string) => generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype });
test('at least three in four carry something; no lunch pail with a jacket and tie; the same with and without npc.', () => {
  let n = 0; for (const p of pool) {
    const o = of(p, p.archetype); if (o.props.length) n++;
    if (o.props.includes('lunchPail')) assert.ok(!o.tie && !/suitJacket|sportCoat/.test(o.outer?.kind ?? ''));
    assert.deepEqual(o, of(p, p.archetype.replace('npc.', '')), 'the bake asks without npc., the street with it');
    const { props: _a, ...rest } = o, { props: _b, ...plain } = of(p, 'npc.somebody_else'); assert.deepEqual(rest, plain);
  }
  console.log(`${n} of ${pool.length} carry something`); assert.ok(n > 0.75 * pool.length);
});
test('a uniform gets nothing', () => assert.deepEqual(generateOutfit(9, { sex: 1, age: 40, archetype: 'npc.beat_cop' }).props, ['nightstick']));
