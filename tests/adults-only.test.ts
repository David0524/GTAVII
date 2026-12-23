/**
 * No-child rule (CHARACTERS_BRIEF, oversight 2026-12-02): every body the game can build is an adult (18+), and no child
 * prop (strollers, prams) is in any spawnable outfit or prop set.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAppearance } from '../src/characters/body/appearance';
import { MIN_ADULT_AGE, ageWeights } from '../src/characters/body/macro';
import { castBuild } from '../src/characters/cast';
import { generateOutfit } from '../src/characters/wardrobe/outfit';

test('every generated body is 18 or older, whatever is asked for', () => {
  for (let s = 1; s <= 5000; s++) {
    const a = generateAppearance(s * 2654435761 >>> 0);
    assert.ok(a.age >= MIN_ADULT_AGE && a.body.macro.age >= MIN_ADULT_AGE, `seed ${s}: age ${a.age}`);
  }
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

test('heads that read too young are out of the street pool', async () => {
  const { HeadLibrary } = await import('../src/characters/heads/rocketbox');
  const lib = Object.create(HeadLibrary.prototype) as { index: unknown[]; pool: { id: string }[] };
  lib.index = ['Female_Adult_01', 'Female_Adult_11', 'Female_Adult_12'].map((id) => ({ id, tag: {} }));
  assert.deepEqual(lib.pool.map((h) => h.id), ['Female_Adult_01']);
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
