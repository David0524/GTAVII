/** Everyone in the street and in the rooms is clearly an adult: height, build, haircut and the built shape, not only the written age (oversight, 24 Dec). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lowCut, readsYoung, adultSeed, YOUNG_HEADS } from '../src/characters/body/adult';
import { generateAppearance, streetCut } from '../src/characters/body/appearance';
import { setCardHair, shapeOf } from '../src/characters/build/hair';
import { personSeed, KIND } from '../src/characters/persons';
import { streetShape, LIMITS } from '../tools/characters/adult-shape';

const pool = JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { i: number; seed: number; age: number; headId: string | null }[];
test('every baked person: 25 or older, no small or slight young build, at least 6.8 heads tall', () => {
  for (const p of pool) {
    const { a, s } = streetShape(p.seed), why = readsYoung(a);
    assert.ok(p.age >= 25 && a.age >= 25, `${p.i} is ${p.age}`); assert.equal(why, null, `${p.i}: ${why}`); assert.ok(!YOUNG_HEADS.includes(p.headId ?? ''), `${p.i}: ${p.headId}`); assert.ok(s.heads >= 6.8, `${p.i}: ${s.heads.toFixed(2)} heads tall`);
    assert.ok(s.chin >= LIMITS.chin[0] && s.eyes <= LIMITS.eyes[1] && s.eyeline >= LIMITS.eyeline[0], `${p.i}: a child's face proportions ${JSON.stringify(s)}`);
  }
});
test('the two who were reported are gone or have a grown-up cut', () => { for (const seed of [1957464474, 941274040]) { const b = generateAppearance(adultSeed(seed)); assert.equal(readsYoung(b), null); assert.ok(!/^(bob|pageboy|pixie|shag)$/.test(b.hair.style) || b.hair.grey >= 0.4, 'the soft bob is gone'); } });
test('people made up on the spot too, over 3000 seeds, and the written kinds; the street keeps its mix', () => {
  const A = [], B = [], mean = (l: ReturnType<typeof generateAppearance>[], g: (a: (typeof l)[0]) => number) => l.reduce((t, a) => t + g(a), 0) / l.length;
  for (let k = 1; k <= 3000; k++) { const seed = Math.imul(k, 2654435761) >>> 0, s = adultSeed(seed), a = generateAppearance(seed), b = generateAppearance(s); assert.equal(readsYoung(b), null, `seed ${seed}`); assert.equal(a.sex >= 0.5, b.sex >= 0.5); assert.equal(adultSeed(s), s); A.push(a); B.push(b); }
  for (const man of [false, true]) { const a = A.filter((x) => x.sex >= 0.5 === man), b = B.filter((x) => x.sex >= 0.5 === man), short = man ? 1.68 : 1.58;
    assert.ok(Math.abs(mean(a, (x) => x.stature) - mean(b, (x) => x.stature)) < 0.02, 'as tall as before'); assert.ok(Math.abs(mean(a, (x) => x.skin.melanin) - mean(b, (x) => x.skin.melanin)) < 0.02, 'skin as before');
    assert.ok(mean(b, (x) => +(x.stature < short)) > 0.6 * mean(a, (x) => +(x.stature < short)), 'short people are still there'); }
  for (const kind of Object.keys(KIND)) for (let k = 1; k < 40; k++) assert.equal(readsYoung(generateAppearance(personSeed(kind, k * 7919))), null, kind);
});

test('on Low nobody wears a cap of hair down to the brows, and nobody anywhere is small, round-faced and under forty', () => {
  setCardHair(false); try { for (const style of ['short', 'sidePart', 'slick', 'shag', 'earLength', 'feathered', 'longStraight', 'bob', 'ponytail', 'braid', 'updo', 'setCurls', 'flip', 'pageboy', 'pixie', 'centerPart', 'pressedCurl', 'afro', 'afroShort', 'curlyMid'] as const) assert.ok(shapeOf(style).fringe >= 0.07, `${style}: ${shapeOf(style).fringe}`); } finally { setCardHair(true); }
  streetCut.of = lowCut; try { for (let i = 0; i < 400; i++) { const a = generateAppearance(adultSeed(i * 104729 + 11)); assert.ok(a.age >= (a.sex >= 0.5 ? 32 : 33), `${a.seed}: ${a.age} on Low`); } for (let i = 0; i < 3000; i++) { const a = generateAppearance(i * 7919 + 3); if (a.age < 45) assert.ok(!/^(bob|pageboy|pixie|longStraight|centerPart|ponytail|braid|shag|earLength|curlyMid|feathered|flip)$/.test(a.hair.style), `${a.seed}: ${a.hair.style}`); } } finally { streetCut.of = null; }
  assert.ok(shapeOf('pageboy').fringe < 0.02); // (with cards a fringe is a fringe)
  const like = (age: number, stature: number, weight: number) => readsYoung({ sex: 0, age, stature, body: { macro: { weight, muscle: 0.5 } }, hair: { style: 'setCurls', grey: 0 }, facialHair: 'none' } as never);
  assert.ok(like(36, 1.63, 0.6)); assert.equal(like(36, 1.72, 0.6), null); assert.equal(like(46, 1.63, 0.6), null); assert.equal(like(38, 1.68, 0.45), null);
});
