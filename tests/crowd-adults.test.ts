/** Everyone in the street and in the rooms is clearly an adult: height, build, haircut and the built shape, not only the written age (oversight, 24 Dec). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lowCut, readsYoung, adultSeed, girlishFromBehind, grayFromBehind, grownClothes, slightUnderHair, smoothFace, SEEN_MIN, SHORT, TALL, YOUNG_HEADS } from '../src/characters/body/adult';
import { generateAppearance, streetCut } from '../src/characters/body/appearance';
import { setCardHair, shapeOf } from '../src/characters/build/hair';
import { personSeed, KIND, ONE } from '../src/characters/persons';
import { grownSeed, outfitOf } from '../src/characters/crowd/behind';
import { atDeuce, castRoom, fitsAdultPlace, streetMix, wearOf, type Look } from '../src/characters/crowd/casting';
import { silhouette } from '../tools/crowd/bake/silhouette';
import { crowdHeads } from '../tools/characters/cast-heads';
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
  for (const man of [false, true]) { const a = A.filter((x) => x.sex >= 0.5 === man), b = B.filter((x) => x.sex >= 0.5 === man), short = man ? 1.72 : 1.66;
    assert.ok(Math.abs(mean(a, (x) => x.stature) - mean(b, (x) => x.stature)) < (man ? 0.02 : 0.045), 'hardly taller than before'); assert.ok(Math.abs(mean(a, (x) => x.skin.melanin) - mean(b, (x) => x.skin.melanin)) < 0.02, 'skin as before');
    assert.ok(mean(b, (x) => +(x.stature < short)) > 0.4 * mean(a, (x) => +(x.stature < short)), 'the shorter half is still there'); }
  for (const kind of Object.keys(KIND)) for (let k = 1; k < 40; k++) assert.equal(readsYoung(generateAppearance(personSeed(kind, k * 7919))), null, kind);
});

test('on Low nobody wears a cap of hair down to the brows, and nobody anywhere is small, round-faced and under forty', () => {
  setCardHair(false); try { for (const style of ['short', 'sidePart', 'slick', 'shag', 'earLength', 'feathered', 'longStraight', 'bob', 'ponytail', 'braid', 'updo', 'setCurls', 'flip', 'pageboy', 'pixie', 'centerPart', 'pressedCurl', 'afro', 'afroShort', 'curlyMid'] as const) assert.ok(shapeOf(style).fringe >= 0.07, `${style}: ${shapeOf(style).fringe}`); } finally { setCardHair(true); }
  streetCut.of = lowCut; try { for (let i = 0; i < 400; i++) { const a = generateAppearance(adultSeed(i * 104729 + 11)); assert.ok(a.age >= (a.sex >= 0.5 ? 32 : 33), `${a.seed}: ${a.age} on Low`); } for (let i = 0; i < 3000; i++) { const a = generateAppearance(i * 7919 + 3); if (a.age < 45) assert.ok(!/^(bob|pageboy|pixie|longStraight|centerPart|ponytail|braid|shag|earLength|curlyMid|feathered|flip)$/.test(a.hair.style), `${a.seed}: ${a.hair.style}`); } } finally { streetCut.of = null; }
  assert.ok(shapeOf('pageboy').fringe < 0.02); // (with cards a fringe is a fringe)
  const like = (age: number, stature: number, weight: number) => readsYoung({ sex: 0, age, stature, body: { macro: { weight, muscle: 0.5 } }, hair: { style: 'setCurls', grey: 0 }, facialHair: 'none' } as never);
  assert.ok(like(36, 1.63, 0.6)); assert.equal(like(36, 1.72, 0.6), null); assert.equal(like(46, 1.63, 0.6), null); assert.equal(like(38, 1.68, 0.45), null);
});

/** From behind (oversight, 30 Dec): three short people in pictures of an older crowd could be taken for children. The height, the hair and the clothes have to say it, for everybody the game can draw:
 *  the baked people one by one, the written ones one by one, the made-up ones by the rule their seed goes through (every seed passes it; 20,000 are tried) */
test('nobody short can be taken for a child from behind: the whole pool, every written person, twenty thousand made up', async () => {
  for (const p of pool) { const { a } = streetShape(p.seed), h = await crowdHeads(p); assert.ok(h >= 7, `${p.i}: ${h.toFixed(2)} heads tall`);
    if (a.stature < SHORT) assert.ok(grayFromBehind(a) && grownClothes(wearOf(p as never)), `${p.i}: ${a.stature.toFixed(2)} m, ${a.age}, gray ${a.hair.grey.toFixed(2)}`); if (a.sex >= 0.5) assert.ok(a.stature >= (a.age < 45 ? TALL : SHORT), `${p.i}`); }
  for (const [k, o] of Object.entries(ONE)) { const a = generateAppearance(o.seed); assert.ok(a.stature >= (/^club_/.test(k) ? TALL : SHORT) || (grayFromBehind(a) && a.stature >= 1.55), `${k}: ${a.stature.toFixed(2)} m, ${a.age}`); }
  for (let k = 1; k <= 20000; k++) { const s = adultSeed(Math.imul(k, 2246822519) >>> 0), a = generateAppearance(s); assert.ok(a.stature >= SHORT, `${s}: ${a.stature}`); }
  for (let k = 1; k <= 1500; k++) { const { s } = streetShape(adultSeed(Math.imul(k, 3266489917) >>> 0)); assert.ok(s.heads >= 6.88, `${k}: ${s.heads}`); }
  for (const kind of Object.keys(KIND)) for (let k = 1; k < 200; k++) assert.ok(generateAppearance(personSeed(kind, k * 104729)).stature >= (KIND[kind].tall ? TALL : SHORT), kind);
});
test('with the hair counted as head: nobody slight and without gray hair stands under 5.9 heads tall', async () => {
  for (const p of pool as unknown as { i: number; seed: number; verts: number; headId: string | null }[]) { const a = generateAppearance(p.seed), q = await silhouette(p); assert.ok(q.seen >= SEEN_MIN || !slightUnderHair(a), `${p.i}: ${q.seen.toFixed(2)} with ${a.hair.style}, ${a.stature.toFixed(2)} m`); }
});
test('no short dress without a bag on a small woman without gray hair, and nobody seems barefoot: the pool, and every archetype made up', async () => {
  const { apart, linOf } = await import('../src/characters/wardrobe/dye'), bare = (s: number, o: ReturnType<typeof outfitOf>) => o.bottom.kind === 'skirt' && apart(linOf(o.shoes.color), linOf(generateAppearance(s).skin.tone)) < 16 || (o.shoes.kind === 'sandal' && apart(linOf(o.shoes.color), linOf(generateAppearance(s).skin.tone)) < 40);
  const tent = (s: number, o: ReturnType<typeof outfitOf>) => generateAppearance(s).stature < 1.7 && /raincoat|trench|overcoat/.test(o.outer?.kind ?? '');
  for (const p of pool as unknown as { i: number; seed: number; archetype: string }[]) { const o = outfitOf(p.seed, p.archetype); assert.ok(!girlishFromBehind(generateAppearance(p.seed), o), `${p.i}`); assert.ok(!bare(p.seed, o), `${p.i} seems barefoot`); assert.ok(!tent(p.seed, o), `${p.i}: a long coat on ${generateAppearance(p.seed).stature.toFixed(2)} m`); }
  const kinds = fs.readdirSync('content/npc_archetypes').filter((f) => f.endsWith('.json')).map((f) => `npc.${f.slice(0, -5)}`); let feet = 0, n = 0;
  for (const a of [...kinds, 'npc.occupant.public_bar', 'npc.occupant.customer_counter', undefined]) for (let k = 1; k <= 60; k++) { const s = grownSeed(Math.imul(k, 2246822519) >>> 0, a), o = outfitOf(s, a); if (!ONE[(a ?? '').slice(4)]) { n++; assert.ok(!girlishFromBehind(generateAppearance(s), o), `${a} ${s}`); if (bare(s, o)) feet++; assert.ok(!tent(s, o), `${a} ${s}: a long coat on somebody small`); } } assert.ok(feet < 0.003 * n, `${feet} of ${n} seem barefoot`);
});
test('at an adult place nobody under 1.68 m and nobody with a smooth face', () => {
  for (const how of ['scan', 'own'] as const) for (let k = 1; k <= 1500; k++) { const a = generateAppearance(adultSeed(Math.imul(k, 2246822519) >>> 0, how)); assert.ok(a.stature >= TALL, `${a.seed}`); if (how === 'own') assert.ok(!smoothFace({ sex: a.sex, age: a.age, headId: null }), `${a.seed}`); }
  const all = pool as unknown as Look[]; for (const role of ['public_bar', 'bartender', 'moviegoer', 'theater_audience']) for (let v = 0; v < 300; v++) for (const i of castRoom(role, v * 7919, all)) assert.ok(fitsAdultPlace(all[i]), `${role}: ${pool[i].i}`);
  const women = all.filter((p) => !p.job && p.sex < 0.5 && fitsAdultPlace(p)), men = all.filter((p) => !p.job && p.sex >= 0.5 && fitsAdultPlace(p)); assert.ok(women.length >= 6 && men.length >= 50, `${women.length} women, ${men.length} men`);
  assert.ok(atDeuce(-653, -1560) && atDeuce(-814, -1535) && !atDeuce(-240, -400)); assert.equal(streetMix(-700, -1560, 21.5), 'deuce');
});
