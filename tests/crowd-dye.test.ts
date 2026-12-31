/** Clothes colours for copies of one person (wardrobe/dye.ts): how many there are, that they differ, stay muted, and are the same in every ring. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { apart, dyesOf, GAIN_MAX, hexOf, linOf, packGain, unpackGain, wearDye, type RGB } from '../src/characters/wardrobe/dye';
import { generateAppearance } from '../src/characters/body/appearance';
import { grownSeed, outfitOf } from '../src/characters/crowd/behind';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { otherClothes } from '../src/characters/crowd/casting';
import { farCloth, offSkin } from '../src/characters/crowd/CrowdRenderer';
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
test('nobody wears cloth the colour of their own skin: they would seem undressed from afar and on Low', () => {
  const near = (skin: string, o: ReturnType<typeof outfit>) => [apart(linOf((o.outer ?? o.top).fabric.color), linOf(skin)) < 17, apart(linOf(o.bottom.fabric.color), linOf(skin)) < 10];
  for (const p of pool) for (const d of [null, ...dyesOf(outfit(p), p.seed, p.sex < 0.5, tone(p))]) { const [u, l] = near(tone(p), wearDye({ ...outfit(p) }, d)); assert.ok(!u && !l, `${p.seed}: ${u ? 'upper' : 'lower'}`); }
  let n = 0; for (const a of ['npc.occupant.customer_counter', 'npc.occupant.public_bar', 'npc.commuter', 'npc.shopper', undefined]) for (let k = 1; k <= 300; k++) { const s = grownSeed(Math.imul(k, 2246822519) >>> 0, a), o = outfitOf(s, a); if (o.uniform) continue; const [u, l] = near(generateAppearance(s).skin.tone, o); if (u || l) n++; } assert.equal(n, 0);
  for (const h of ['#d8b49c', '#99715a', '#5d4033']) for (let i = 0; i < CROWD_PALETTE.length; i++) assert.ok(apart(linOf(CROWD_PALETTE[offSkin(i, linOf(h), 20)]), linOf(h)) >= 20);
});
