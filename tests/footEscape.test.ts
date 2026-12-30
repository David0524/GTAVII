/** Getting away on foot on the real streets, one run at each of six corners (tools/gameplay/footEscape.ts has the method, and the larger sample: 14, 10 and 3 of 24). */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { footEscape } from '../tools/gameplay/footEscape'; import { PLACES } from '../tools/gameplay/policeChain';
const away = async (level: number) => { let n = 0; for (const [, at] of PLACES) if ((await footEscape(at, level, 'walk', 0)).result === 'away') n++; return n; };
test('after a blow an officer saw, one who runs well gets away about half the time', async () => { const n = await away(1); assert.ok(n >= 2 && n <= 5, `${n} of 6`); });
test('at level three he rarely does', async () => { const n = await away(3); assert.ok(n <= 2, `${n} of 6`); });
