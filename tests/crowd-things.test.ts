/** As many people hold something as on film and photographs of the 1970s (docs/refs/crowd.md), it goes with their clothes, and nothing else about them changed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateOutfit } from '../src/characters/wardrobe/outfit';

const pool = (JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { seed: number; archetype: string; sex: number; age: number; job?: string }[]).filter((p) => !p.job);
const of = (p: (typeof pool)[0], archetype: string) => generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype });
test('two men in five and nearly two thirds of the women carry something, and few men are one smooth outline; no lunch pail with a jacket and tie; the same with and without npc.', () => {
  const n = [0, 0], all = [0, 0]; for (const p of pool) {
    const o = of(p, p.archetype); const m = p.sex >= 0.5 ? 1 : 0; all[m]++; if (o.props.length) n[m]++;
    if (o.props.includes('lunchPail')) assert.ok(!o.tie && !/suitJacket|sportCoat/.test(o.outer?.kind ?? ''));
    assert.deepEqual(o, of(p, p.archetype.replace('npc.', '')), 'the bake asks without npc., the street with it');
    const { props: _a, glasses: _g, shoes: a, hat: h1, outer: o1, top: t1, sweat: _s, ...rest } = o, { props: _b, glasses: _h, shoes: b, hat: h2, outer: o2, top: t2, sweat: _w, ...plain } = of(p, 'npc.somebody_else'); assert.deepEqual(rest, plain); assert.deepEqual({ ...t1, tucked: 0 }, { ...t2, tucked: 0 }); if (o2) assert.deepEqual(o1, o2); if (h2) assert.deepEqual(h1, h2); /* (a hat, an open blouson or the shirt out come on top) */ assert.equal(a.kind, b.kind); assert.ok(a.color !== '#8a5a34' || a.kind === 'sandal', 'tan shoes read as bare feet');
  }
  console.log(`women ${n[0]} of ${all[0]}, men ${n[1]} of ${all[1]} carry something`); assert.ok(n[0] / all[0] > 0.52 && n[0] / all[0] < 0.74); assert.ok(n[1] / all[1] > 0.3 && n[1] / all[1] < 0.5);
  // (film counts a quarter of the men; the look critic asked for more: a tucked shirt with empty hands was a mannequin at 15 m)
  const men = pool.filter((p) => p.sex >= 0.5), smooth = men.filter((p) => { const o = of(p, p.archetype); return !o.props.length && !o.outer && !o.hat && o.top.tucked && !o.uniform; }).length; console.log(`${smooth} of ${men.length} men smooth`); assert.ok(smooth / men.length < 0.2);
});
test('a uniform gets nothing', () => assert.deepEqual(generateOutfit(9, { sex: 1, age: 40, archetype: 'npc.beat_cop' }).props, ['nightstick']));
