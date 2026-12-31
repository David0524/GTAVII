/** Getting away on foot on the real streets, one run at each of six corners (tools/gameplay/footEscape.ts has the method, and the larger sample, 30 Dec: 11, 11 at level one and 2, 2 at level three of 24). */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { footEscape } from '../tools/gameplay/footEscape'; import { PLACES } from '../tools/gameplay/policeChain';
const away = async (level: number, seeds = 1) => { let n = 0; for (const [, at] of PLACES) for (let q = 0; q < seeds; q++) if ((await footEscape(at, level, 'walk', q)).result === 'away') n++; return n; };
test('after a blow an officer saw, one who runs well gets away about half the time', async () => { const n = await away(1); assert.ok(n >= 2 && n <= 5, `${n} of 6`); });
test('at level three he rarely does', async () => { const n = await away(3, 4); assert.ok(n >= 2 && n <= 6, `${n} of 24`); /* (the rule: one to three of twelve) */ });
