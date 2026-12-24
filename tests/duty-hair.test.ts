/** Officers and guards wear their hair off the collar (src/characters/body/appearance.ts dutyFit); everyone else is left alone. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateAppearance, dutyFit } from '../src/characters/body/appearance';
test('no loose or big hair on duty, over 2000 seeds', () => {
  const styles = new Set<string>(); let changed = 0;
  for (let s = 1; s <= 2000; s++) for (const u of ['police', 'guard']) { const a = generateAppearance(s), b = dutyFit(a, u); styles.add(b.hair.style); if (a.hair.style !== b.hair.style) changed++; }
  for (const k of ['longStraight', 'centerPart', 'shag', 'feathered', 'flip', 'pageboy', 'ponytail', 'braid', 'bob', 'earLength', 'afro', 'curlyMid']) assert.ok(!styles.has(k), k);
  assert.ok(changed > 100, `changed ${changed}`);
});
test('people out of uniform keep their hair', () => { for (let s = 1; s <= 300; s++) { const a = generateAppearance(s); assert.equal(dutyFit(a, null), a); } });
