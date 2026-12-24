import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { contextPromptFor } from '../src/ui/hud/ContextPrompt';

// a host that offers one verb the way gameplay's nearestInteractable does
const hostOffering = (verb: string, label: string, worldPos: [number, number, number] | null) => ({
  interactable: () => ({ id: verb, verb, label, kind: 'self', keyAction: 'use', key: 'E', alt: null, worldPos }),
  player: () => ({ x: 0, y: 0, z: 0 }),
}) as never;

test('"Take cover" during the escort gets a prompt: no place in the world, so it sits bottom right (oversight P1, fh23)', () => {
  for (const style of ['keyboard', 'xbox', 'playstation', 'touch']) {
    const p = contextPromptFor(hostOffering('cover', 'Take cover', null), style);
    assert.ok(p, `${style}: shown`);
    assert.equal(p!.label, 'Take cover');
    assert.equal(p!.at, undefined, 'unanchored: the bottom-right slot (touch: the context button carries it)');
  }
});

test('every verb gameplay can offer reaches the prompt with its words; the only gap is "Get out" on keys or a pad', () => {
  const src = fs.readFileSync(new URL('../src/gameplay/index.ts', import.meta.url), 'utf8');
  const m = /export const INTERACT_PRIORITY = \[([^\]]+)\]/.exec(src);
  assert.ok(m, 'INTERACT_PRIORITY found in gameplay');
  const verbs = [...m![1].matchAll(/'([a-zA-Z]+)'/g)].map((x) => x[1]);
  assert.ok(verbs.length >= 20 && verbs.includes('cover') && verbs.includes('leaveCover'), `${verbs.length} verbs`);
  for (const verb of verbs) for (const worldPos of [null, [1, 1, 1] as [number, number, number]]) for (const style of ['keyboard', 'xbox', 'touch']) {
    const p = contextPromptFor(hostOffering(verb, `Label ${verb}`, worldPos), style);
    if (verb === 'exitVehicle' && style !== 'touch') { assert.equal(p, null, 'GTA never prompts the way out of a car on keys or a pad'); continue; }
    assert.ok(p && p.label === `Label ${verb}`, `${verb} (${style}, ${worldPos ? 'anchored' : 'unanchored'}) has a prompt`);
  }
});

test('the prompt is on screen the frame it is offered: no fade-in, the fade only on the way out', () => {
  const css = fs.readFileSync(new URL('../src/ui/gta.css', import.meta.url), 'utf8');
  assert.match(css, /\.u-hud \.u-ctx\.on \{ transition: none; \}/);
  // and nothing hides an unanchored prompt on keys or a pad (touch hides it on purpose: the context button says the verb)
  const hides = [...css.matchAll(/([^{}\n]*\.u-ctx[^{}\n]*)\{[^}]*display:\s*none/g)].map((x) => x[1].trim());
  // rules whose target is the prompt itself (the last compound names .u-ctx), not a part of it like the world marker
  const onPrompt = hides.flatMap((s) => s.split(',')).map((s) => s.trim()).filter((s) => /\.u-ctx[^\s]*$/.test(s));
  for (const sel of onPrompt) assert.ok(/body\.touch/.test(sel), `only touch hides the prompt itself: ${sel}`);
});

test("a car in reach is offered on its own key above the spot's other verb (M3: Delroy's cab said only \"Take cover\")", () => {
  const h = { ...(hostOffering('cover', 'Take cover', null) as object), prompts: () => [['vehicle', 'Get in'], ['use', 'Take cover']] } as never;
  const p = contextPromptFor(h, 'keyboard');
  assert.equal(p?.label, 'Get in'); assert.equal(p?.key, 'vehicle'); assert.deepEqual(p?.also, { key: 'use', label: 'Take cover' });
  assert.equal(contextPromptFor(h, 'touch')?.label, 'Take cover', 'the car has its own button on touch');
});
