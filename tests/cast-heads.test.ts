/** The cast's heads as drawn (baked or pool head, scaled to the body) are an adult's size: 7 to 8 to the height. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { castHeads } from '../tools/characters/cast-heads';

test('every named cast member stands 7 to 8 heads tall, and nobody is under 1.52 m', async () => {
  const R = await castHeads(); assert.ok(R.length >= 50);
  for (const r of R) { assert.ok(r.stature >= 1.52, `${r.id}: ${r.stature} m`); if (r.head) assert.ok(r.heads >= 7 && r.heads <= 8, `${r.id}: ${r.heads.toFixed(2)} heads (${r.head})`); }
});
