/** People have people's proportions: against ANSUR II (2012) and ANSUR (1988), tools/characters/lib/proportions.ts. Street people on average within 1.5 standard deviations of the survey on every size, nobody's head, neck or shoulders beyond 3. In the stock stance: the captured takes' shoulders are posture, tools/characters/posture.ts. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const SIZES = ['heads', 'frontNeck', 'neckCirc', 'bideltoid', 'acromion', 'chestDepth', 'chestBreadth', 'waistDepth', 'hipBreadth', 'foot', 'hand'];
test('street people and leads measure up to the body survey', async () => {
  process.env.STOCK = '1'; const f0 = globalThis.fetch;
  try {
    const { initProportions, proportions } = await import('../tools/characters/lib/proportions'); await initProportions(fs);
    const R = []; for (let s = 1; s <= 36; s++) R.push(await proportions(s, { seconds: 1 }));
    for (const male of [true, false]) for (const k of SIZES) { const z = R.filter((r) => r.male === male).map((r) => r.z[k]), m = z.reduce((a, b) => a + b, 0) / z.length; assert.ok(Math.abs(m) < 1.5, `${male ? 'men' : 'women'}: ${k} ${m.toFixed(2)} standard deviations from the survey`); }
    for (const id of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) R.push(await proportions(id, { seconds: 1 }));
    for (const r of R) for (const k of ['heads', 'neckCirc', 'bideltoid']) assert.ok(Math.abs(r.z[k]) < 3, `${r.who}: ${k} ${r.v[k].toFixed(3)}, ${r.z[k].toFixed(1)} standard deviations`);
  } finally { globalThis.fetch = f0; delete process.env.STOCK; }
});
