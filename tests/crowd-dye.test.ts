/** Clothes colours for copies of one person (wardrobe/dye.ts): how many there are, that they differ, stay muted, and are the same in every ring. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { apart, dyesOf, GAIN_MAX, lendDye, loudOf, hexOf, linOf, packGain, unpackGain, wearDye, type RGB } from '../src/characters/wardrobe/dye';
import { generateAppearance } from '../src/characters/body/appearance';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { otherClothes } from '../src/characters/crowd/casting';
import { farCloth } from '../src/characters/crowd/CrowdRenderer';
import { CROWD_PALETTE, FAR_CLOTH } from '../src/characters/crowd/crowdMaterial';

const pool = (JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { seed: number; archetype: string; sex: number; age: number; job?: string }[]).filter((p) => !p.job);
const tone = (p: (typeof pool)[0]) => generateAppearance(p.seed).skin.tone;
const outfit = (p: (typeof pool)[0]) => generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype: p.archetype });

test('nearly everybody has three more colours of clothes, each plainly another', () => {
  let three = 0, none = 0;
  for (const p of pool) {
    const o = outfit(p), l = dyesOf(o, p.seed, p.sex < 0.5, tone(p)); if (l.length === 3) three++; if (!l.length) none++;
    const looks = [o, ...l.map((d) => wearDye({ ...outfit(p) }, d))].map((q) => [linOf((q.outer ?? q.top).fabric.color), linOf(q.bottom.fabric.color)] as [RGB, RGB]);
    for (let a = 0; a < looks.length; a++) for (let b = a + 1; b < looks.length; b++) assert.ok(apart(looks[a][0], looks[b][0]) > 9 || apart(looks[a][1], looks[b][1]) > 9, `${p.seed}: ${a} and ${b} look alike`);
    for (const d of l) for (const g of [d.upper, d.lower]) if (g) assert.ok(g.every((v) => v > 0 && v <= GAIN_MAX), `${p.seed}: ${g}`);
  }
  console.log(`${pool.length} people: ${three} with three, ${none} with none`); /* (three quarters: no dye may come near the wearer's own skin) */ assert.ok(three > 0.75 * pool.length && none < 0.09 * pool.length);
});
test('the factors survive the trip to the graphics card, and every ring shows one colour', () => {
  let worst = 0;
  for (const p of pool) for (const d of dyesOf(outfit(p), p.seed, p.sex < 0.5, tone(p))) {
    const o = outfit(p), own = linOf((o.outer ?? o.top).fabric.color), near = wearDye({ ...o }, d), want = linOf((near.outer ?? near.top).fabric.color);
    const g = unpackGain(packGain(d.upper)); worst = Math.max(worst, apart(own.map((v, k) => v * g[k]) as RGB, want));
  }
  assert.ok(worst < 3.5, `mid and near apart ${worst.toFixed(1)}`); assert.equal(packGain(null), 0); assert.deepEqual(unpackGain(0), [1, 1, 1]); assert.equal(Math.fround(packGain([4, 4, 4])), packGain([4, 4, 4]));
  const list = [...CROWD_PALETTE, ...FAR_CLOTH], off = pool.map((p) => { const o = outfit(p), c = linOf((o.outer ?? o.top).fabric.color), [k, v] = farCloth(c); return apart(c, linOf(list[k]).map((q) => q * v) as RGB); }).sort((a, b) => a - b);
  console.log(`far ring: median ${off[off.length >> 1].toFixed(1)}, 90% under ${off[Math.floor(off.length * 0.9)].toFixed(1)} apart`); assert.ok(off[off.length >> 1] < 9 && off[Math.floor(off.length * 0.9)] < 22);
});
test('a uniform is never dyed; a copy takes a colour no other copy near wears', () => {
  const cop = generateOutfit(5, { sex: 1, age: 40, archetype: 'npc.beat_cop' }); assert.ok(cop.uniform); assert.deepEqual(dyesOf(cop, 5), []);
  assert.equal(otherClothes(4, 1, []), 1); assert.equal(otherClothes(4, 1, [{ c: 1, d: 5 }]), 2); assert.equal(otherClothes(2, 0, [{ c: 0, d: 5 }, { c: 1, d: 30 }]), 1); assert.equal(hexOf(linOf('#283148')), '#283148');
});
test('in a borrowed body everybody wears their own colours: no street of red shirts while the bodies are loading', () => {
  const red = (f: (body: ReturnType<typeof outfit>, p: (typeof pool)[0], d: ReturnType<typeof dyesOf>[0] | null) => ReturnType<typeof outfit>) => {
    let n = 0, all = 0; for (const b of pool.slice(0, 24)) for (const p of pool) for (const d of [null, ...dyesOf(outfit(p), p.seed, p.sex < 0.5)]) { all++; if (loudOf(f(outfit(b), p, d)) === 'red') n++; } return n / all;
  };
  const theirs = red((_, p, d) => wearDye(outfit(p), d)), lent = red((b, p, d) => wearDye(b, lendDye(b, wearDye(outfit(p), d)))), before = red((b, _, d) => wearDye(b, d));
  console.log(`red: own bodies ${(100 * theirs).toFixed(1)}%, lent ${(100 * lent).toFixed(1)}%, their own dye on another's shirt ${(100 * before).toFixed(1)}%`);
  assert.ok(Math.abs(lent - theirs) < 0.04, `${lent} against ${theirs}`);
  for (const b of pool) for (const p of pool.slice(0, 40)) { const d = lendDye(outfit(b), outfit(p)); for (const g of [d.upper, d.lower]) if (g) assert.ok(g.every((v) => v > 0 && v <= GAIN_MAX + 1e-6)); }
});
