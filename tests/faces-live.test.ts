/** Passers-by have faces of their own: a resting look from the seed, never the scan's bare neutral, never even, eyes never held wide or half shut. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { restOfSeed, restOf } from '../src/characters/face/rest';

const total = (m: Record<string, number>, k: string, s: 'L' | 'R') => (m[`${k}_`] ?? 0) + (m[`${k}_${s}`] ?? 0);
test('a stranger rests in a look of their own, the same each time', () => {
  const seen = new Set<string>();
  for (let s = 1; s <= 200; s++) {
    const r = restOfSeed(s), m = r.mix; assert.deepEqual(r, restOfSeed(s)); seen.add(JSON.stringify(m));
    for (const side of ['L', 'R'] as const) { const b = total(m, 'eyeBlink', side); assert.ok(b >= 0.07 && b <= 0.42, `seed ${s}: lids ${b}`); }
    assert.ok(['browOuterUp', 'browDown', 'mouthSmile', 'eyeBlink', 'mouthPress', 'cheekSquint'].some((k) => Math.abs(total(m, k, 'L') - total(m, k, 'R')) > 0.02), `seed ${s}: both halves alike`);
    assert.ok(r.blink! >= 0.7 && r.blink! <= 1.4);
  }
  assert.equal(seen.size, 200);
});
test('the cast keep their written looks within what a face does at rest', () => {
  for (const h of ['char.harold_cho', 'char.jimmy_brannock', 'char.carl_mayhew', 'char.nick_varelas']) for (const [k, x] of Object.entries(restOf(h).mix)) assert.ok(x <= 0.5, `${h} ${k} ${x}`);
});
