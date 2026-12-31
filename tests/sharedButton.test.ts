import { test } from 'node:test'; import assert from 'node:assert/strict'; import { HOLD_S, SharedButton, carFirst } from '../src/input/sharedButton'; import { contextPromptFor } from '../src/ui/hud/ContextPrompt';
/** the button is down from the first frame on for `s` seconds; what it chose, and when */
const press = (b: SharedButton, s: number, dt: number) => { const out: [string, number][] = []; for (let t = 0, first = true; t < s + 0.5; t += dt, first = false) { const k = b.update(t < s, first, dt); if (k) out.push([k, t]); } return out; };
test('a tap takes the first offer, holding takes the second, once, at any frame rate', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 10]) { const b = new SharedButton();
    assert.deepEqual(press(b, 0.15, dt).map((x) => x[0]), ['tap'], `${dt}`); const h = press(b, 1.5, dt); assert.deepEqual(h.map((x) => x[0]), ['hold'], `${dt}`); assert.ok(h[0][1] >= HOLD_S - dt - 1e-9 && h[0][1] < HOLD_S + dt, `${h[0][1]}`); assert.equal(b.spent, false); }
  assert.equal(new SharedButton().update(false, true, 1 / 60), 'tap', 'down and up between two frames');
});
test('after a hold the finger that is still down does nothing more', () => { const b = new SharedButton(); b.update(true, true, 0); while (b.update(true, false, 0.05) !== 'hold'); assert.equal(b.spent, true); assert.equal(b.update(true, true, 0.05), null); b.update(false, false, 0.05); assert.equal(b.spent, false); assert.equal(b.update(false, true, 0.05), 'tap'); });
test('a car goes first, but not before a policeman who waits', () => { assert.equal(carFirst('cover'), true); assert.equal(carFirst(undefined), true); assert.equal(carFirst('payOff'), false); assert.equal(carFirst('surrender'), false); });
test('the prompt names both: on keys each with its own, on a controller the second as held', () => {
  const host = (shared: boolean, prompts: [string, string][]) => ({ input: { sharesButton: () => shared }, prompts: () => prompts, player: () => ({ x: 0, y: 0, z: 0 }), interactable: () => ({ verb: 'use', label: 'Shop', keyAction: 'use' }) }) as never;
  const list: [string, string][] = [['use', 'Shop'], ['vehicle', 'Sit down and eat']], k = contextPromptFor(host(false, list), 'keyboard')!, p = contextPromptFor(host(true, list), 'xbox')!, c = contextPromptFor(host(true, [list[1], list[0]]), 'xbox')!;
  assert.equal(k.key, 'vehicle'); assert.equal(k.also?.label, 'Shop'); assert.equal(p.label, 'Shop'); assert.equal(p.alt?.label, 'Sit down and eat'); assert.equal(p.also, undefined); assert.equal(c.label, 'Sit down and eat'); assert.equal(c.alt?.label, 'Shop');
});
