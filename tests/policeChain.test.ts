/** Playtest B26: the police never came. From the blow to the arrest on the real streets, day and night (tools/gameplay/policeChain.ts prints the whole table). */
import test from 'node:test'; import assert from 'node:assert/strict'; import { PLACES, chain } from '../tools/gameplay/policeChain';
for (const [name, at] of PLACES) for (const h of [14, 23]) test(`${name}, ${h}:00: whoever is reported and stands there is arrested`, async () => {
  const r = await chain(at, h * 60, { seconds: 180, kind: 'assault' }); assert.ok(r.sent === null ? r.arrested !== null /* (a beat cop in the same street had him before anybody was sent) */ : r.sent < 60, `sent ${r.sent}`); assert.ok(r.near !== null && r.near < 180, `near ${r.near}`); assert.ok(r.arrested !== null, `nobody arrested him: ${JSON.stringify(r)}`);
});
for (const [name, at] of PLACES) test(`${name}: a beat cop of the street who sees a blow acts within two seconds`, async () => { const r = await chain(at, 14 * 60, { seconds: 90, cop: 4 }); assert.ok(r.stop !== null && r.stop <= 2, `stop ${r.stop}`); assert.ok(r.arrested !== null, JSON.stringify(r)); });
test('and one who waits in a lobby is found there', async () => { const r = await chain('Broadway & W 28th St', 23 * 60, { seconds: 240, kind: 'assault', room: true }); assert.ok(r.arrested !== null, JSON.stringify(r)); });
