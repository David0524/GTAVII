/**
 * No-child rule (CHARACTERS_BRIEF, oversight 2026-12-02): every body the game can build is an adult (25+), and no child
 * prop (strollers, prams) is in any spawnable outfit or prop set.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAppearance } from '../src/characters/body/appearance';
import { MIN_ADULT_AGE, ageWeights } from '../src/characters/body/macro';
import { castBuild } from '../src/characters/cast';
import { generateOutfit } from '../src/characters/wardrobe/outfit';

test('every generated body is 25 or older, whatever is asked for', () => {
  for (let s = 1; s <= 5000; s++) {
    const a = generateAppearance(s * 2654435761 >>> 0);
    assert.ok(a.age >= MIN_ADULT_AGE && a.body.macro.age >= MIN_ADULT_AGE, `seed ${s}: age ${a.age}`); assert.ok(a.stature >= 1.52, `seed ${s}: ${a.stature} m`);
  }
  assert.ok(MIN_ADULT_AGE >= 25);
  for (const age of [-5, 0, 8, 11, 15, 17, 17.9, NaN]) {
    const a = generateAppearance(7, { age, minAge: age, maxAge: age });
    assert.ok(a.age >= MIN_ADULT_AGE && a.body.macro.age >= MIN_ADULT_AGE, `asked ${age}: got ${a.age}`);
  }
  // the morph space's child target never gets weight
  for (let y = 0; y <= 90; y++) assert.equal(ageWeights(y)[0], 0, `child shape at ${y}`);
});

test('no generated young adult has a child\'s features: head, cheeks, eyes, forehead, nose and chin stay in adult ranges', () => {
  for (let s = 1; s <= 5000; s++) {
    const a = generateAppearance(s * 2654435761 >>> 0), l = a.body.locals; if (a.age >= 36) continue;
    assert.ok((l['head/head-round'] ?? 0) <= 0.12 && l['cheek/lr-cheek-volume-incr'] <= 0 && l['eyes/lr-eye-scale-incr'] <= 0 && l['forehead/forehead-scale-vert-incr'] <= 0 && l['chin/chin-prominent-incr'] > 0 && l['nose/nose-scale-vert-incr'] > 0, `seed ${s}`);
    if (a.age < 32) assert.equal(a.hair.grey, 0, `seed ${s}: grey at ${a.age}`);
  }
});

test('the built bodies measure as adults: head to height, face, eyes and lower face, on 500 street people', async () => {
  const { streetShape, adultShape, LIMITS } = await import('../tools/characters/adult-shape');
  const out = (s: Record<string, number>) => (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).filter((k) => s[k] < LIMITS[k][0] || s[k] > LIMITS[k][1]).map((k) => `${k} ${s[k].toFixed(3)}`);
  const bad: string[] = [];
  for (let k = 1; k <= 500; k++) { const seed = (k * 2654435761) >>> 0, { a, s } = streetShape(seed), o = out(s as never); if (o.length) bad.push(`seed ${seed} age ${a.age}: ${o.join(', ')}`); }
  assert.equal(bad.length, 0, bad.join('\n'));
  // it can fail: the same people with the features that read young pushed to their ends are all caught
  for (let k = 1; k <= 20; k++) { const { a } = streetShape(k * 7919); assert.ok(out(adultShape(youngLooking(a)) as never).length > 0, `control ${k} passed`); }
});

const youngLooking = (a: ReturnType<typeof generateAppearance>) => ({ ...a.body, stature: Math.min(a.stature, 1.5), locals: { ...a.body.locals, 'head/head-round': 1, 'head/head-fat-incr': 1, 'eyes/lr-eye-scale-incr': 1, 'eyes/lr-eye-trans-up': -1, 'chin/chin-height-incr': -1, 'chin/chin-prominent-incr': -1, 'chin/chin-jaw-drop-incr': -1, 'head/head-scale-horiz-incr': 1, 'forehead/forehead-scale-vert-incr': 1 } });

test('no girlish dress: no boots, flats or sneakers with a skirt under 60, no ponytail or braid on the street', () => {
  for (let s = 1; s <= 5000; s++) {
    const a = generateAppearance(s * 2654435761 >>> 0); if (a.sex >= 0.5) continue; const o = generateOutfit(s, { sex: a.sex, age: a.age });
    assert.ok(!['ponytail', 'braid'].includes(a.hair.style), `seed ${s}: ${a.hair.style}`);
    if (!o.uniform && a.age < 60 && (o.bottom.kind === 'skirt' || o.bottom.kind === 'shorts')) assert.ok(['pump', 'platform', 'sandal'].includes(o.shoes.kind), `seed ${s}: ${o.shoes.kind} with a ${o.bottom.kind}`);
  }
});

test('the written strangers are the people their sheets describe: women of 34 and 35, in a dress, no handcart', async () => {
  const { personSeed } = await import('../src/characters/archetypes');
  for (const [id, wardrobe] of [['npc.fit_model', 'Carla, fit model (34): a sample dress, one shoe, a garment-district pace.'], ['npc.club_newcomer', 'A woman of about 35 in a cheap summer dress, one suitcase; new to the city and the job, not young.']]) {
    const s = personSeed(id, 12345), a = generateAppearance(s), o = generateOutfit(s ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: id.slice(4), wardrobe } as never);
    assert.ok(a.sex < 0.5 && a.age >= 34 && a.age <= 35 && o.dress && !o.props.includes('handcart'), `${id}: ${a.sex} ${a.age} ${o.dress} ${o.props}`);
  }
  assert.equal(personSeed('npc.shopper', 77), 77);
});

test('every written person has the sex, age and clothes of their sheet; a kind keeps its sex and age for any seed', async () => {
  const { ONE, KIND, personSeed } = await import('../src/characters/persons');
  assert.equal(new Set(Object.values(ONE).map((p) => p.seed)).size, Object.keys(ONE).length, 'two people share a body');
  for (const [id, p] of Object.entries(ONE)) {
    const a = generateAppearance(personSeed(id, 5)), o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: id });
    assert.ok((a.sex >= 0.5 ? 1 : 0) === p.sex && a.age >= p.age[0] && a.age <= p.age[1], `${id}: ${a.sex} ${a.age}`);
    if (/dress(?! shirt)/.test(p.wear ?? '')) assert.ok(o.dress && o.bottom.kind === 'skirt', `${id}: no dress`);
    if (/slacks|trousers|jeans|suit/.test(p.wear ?? '')) assert.ok(['trousers', 'jeans'].includes(o.bottom.kind) && o.bottom.length >= 2, `${id}: ${o.bottom.kind} ${o.bottom.length}`);
  }
  for (const [id, k] of Object.entries(KIND)) for (let s = 1; s <= 60; s++) { const a = generateAppearance(personSeed(id, s * 7919)); assert.ok((k.sex === undefined || (a.sex >= 0.5 ? 1 : 0) === k.sex) && a.age >= k.age[0] && a.age <= k.age[1], `${id} seed ${s}: ${a.sex} ${a.age}`); }
});

test('heads that read too young are out of the street pool', async () => {
  const { HeadLibrary } = await import('../src/characters/heads/rocketbox');
  const lib = Object.create(HeadLibrary.prototype) as { index: unknown[]; pool: { id: string }[] };
  const all = (JSON.parse((await import('node:fs')).readFileSync('public/characters/rb/index.json', 'utf8')) as { heads: { id: string; lead: string | null; tag: { age: number[] } | null }[] }).heads; lib.index = all;
  const photo = lib.pool.filter((h) => !h.id.startsWith('ict_')).map((h) => h.id).sort();
  // (the only photo heads that show their years; the other 21 were looked at and taken out on 24 December)
  assert.deepEqual(photo, ['Female_Adult_02', 'Female_Adult_09', 'Male_Adult_03', 'Male_Adult_04', 'Male_Adult_05', 'Male_Adult_12', 'Male_Adult_13', 'Male_Adult_15', 'Male_Adult_17', 'Male_Adult_20']);
  for (const h of all) if (h.id.startsWith('ict_')) assert.ok(h.tag!.age[0] >= 25, h.id);
  assert.ok(lib.pool.length >= 40, 'enough faces left for a street');
});

test('cast sheets build adults even with a child age written in', () => {
  for (const age of [6, 12, 16, undefined]) {
    const b = castBuild({ id: `test.cast_${age}`, name: 'Test', age } as never);
    assert.ok(b.appearance.age >= MIN_ADULT_AGE && b.appearance.body.macro.age >= MIN_ADULT_AGE);
  }
});

test('no child props in spawnable outfits', () => {
  for (let s = 1; s <= 3000; s++) {
    const a = generateAppearance(s * 40503 >>> 0);
    const o = generateOutfit(s, a);
    for (const p of o.props) assert.doesNotMatch(String(p), /stroller|pram|buggy|baby|toddler|child/i, `seed ${s}: prop ${p}`);
  }
});

test('uniform presets keep their colours under an archetype palette (beat_cop trousers stay navy)', () => {
  for (let s = 1; s <= 50; s++) {
    const a = generateAppearance(s);
    const plain = generateOutfit(s, { ...a, archetype: 'npc.beat_cop' } as never);
    const pal = generateOutfit(s, { ...a, archetype: 'npc.beat_cop', palette: ['#1C2541', '#FFFFFF', '#000000'] } as never);
    assert.equal(pal.uniform, 'police');
    assert.equal(pal.bottom.fabric.color, plain.bottom.fabric.color);
    // the palette leaves the preset's cut alone; uniform trousers are straight-legged (outfit.ts caps them at 3 mm since
    // the wardrobe pass, board 115: the preset's 0.015 had read as boutique flares)
    assert.equal(pal.bottom.flare, plain.bottom.flare);
    assert.equal(pal.bottom.flare, 0.003);
  }
});
