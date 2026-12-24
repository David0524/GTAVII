/** The people in shops: who speaks, when, and that no line comes again until its bag is empty. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShopTalk, type Bark, type Look, type ShopPerson } from '../src/engine/ShopTalk';

const L = (context: string, n = 3): Bark[] => Array.from({ length: n }, (_, i) => ({ context, text: `${context} ${i}` }));
const shops = [...L('cashier.greet', 2), ...L('cashier.idle'), ...L('cashier.wanted', 1), ...L('customer_booth.idle', 2)], service = [...L('greet'), ...L('idle')], street = L('idle');
const P = (o: Partial<ShopPerson> = {}): ShopPerson => ({ id: 1, role: 'staff_cashier', pose: 'stand', x: 2, y: 0, z: 0, ...o }), me = { x: 0, y: 0, z: 0 };
const run = (t: ShopTalk, s: number, people: ShopPerson[], look: Look = null, quiet = false, at = me) => { const out: { t: number; text: string; id: number }[] = []; for (let k = 0; k < s * 4; k++) { const l = t.update(0.25, people, at, look, quiet); if (l) out.push({ t: k / 4, text: l.text, id: l.id }); } return out; };

test('one who serves greets him once, then only now and then; never on top of one another', () => {
  const out = run(new ShopTalk(shops, service, street), 300, [P(), P({ id: 2, role: 'customer_booth', x: 4 })]);
  assert.match(out[0].text, /^cashier.greet/); assert.equal(out.filter((l) => /greet/.test(l.text)).length, 1); assert.ok(out.length >= 7 && out.length <= 20, `${out.length} in five minutes`);
  for (let i = 1; i < out.length; i++) assert.ok(out[i].t - out[i - 1].t >= 7); assert.ok(new Set(out.map((l) => l.id)).size === 2, 'they take turns');
});

test('how he looks comes first; a role without lines borrows them; upstairs, asleep, far off or in a scene: silence', () => {
  assert.equal(run(new ShopTalk(shops, service, street), 5, [P()], 'wanted')[0].text, 'cashier.wanted 0');
  assert.match(run(new ShopTalk(shops, service, street), 5, [P({ role: 'staff_teller' })])[0].text, /^greet/); assert.match(run(new ShopTalk(shops, service, street), 60, [P({ role: 'public_detainee' })])[0].text, /^idle/);
  for (const p of [P({ y: 3.4 }), P({ pose: 'lie' }), P({ x: 9 })]) assert.deepEqual(run(new ShopTalk(shops, service, street), 90, [p]), []);
  assert.deepEqual(run(new ShopTalk(shops, service, street), 90, [P()], null, true), []);
});

test('a bag is heard to its end, and the save remembers', () => {
  const heard = {}, t = new ShopTalk(shops, service, street, heard), idle = run(t, 400, [P()]).filter((l) => /idle/.test(l.text)).map((l) => l.text); for (let i = 0; i + 3 <= idle.length; i += 3) assert.equal(new Set(idle.slice(i, i + 3)).size, 3, `${idle.slice(i, i + 3)}`);
  assert.ok(Object.keys(heard).some((k) => k.startsWith('shop.cashier')));
});
