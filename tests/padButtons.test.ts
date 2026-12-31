import { test } from 'node:test'; import assert from 'node:assert/strict'; import { PAD_PRESETS } from '../src/input/Input';
const MENU = new Set(['confirm', 'back', 'navUp', 'navDown', 'navLeft', 'navRight', 'tabPrev', 'tabNext', 'skip', 'hud']);
/** one button, two verbs, on purpose: getting in is a use (a tap or a hold: sharedButton.ts); it looks behind, and locks on while he aims; the map's waypoint is only read on the map */
const TOGETHER = [['use', 'vehicle'], ['lookBehind', 'lock'], ['waypoint', 'reload'], ['waypoint', 'jump']].map((p) => p.sort().join());
test('no controller button does two things at once in play', () => {
  for (const [name, list] of Object.entries(PAD_PRESETS)) { const by = new Map<number, string[]>(); for (const [b, a] of list) if (!MENU.has(a)) by.set(b, [...(by.get(b) ?? []), a]);
    for (const [b, as] of by) for (let i = 0; i < as.length; i++) for (let k = 0; k < i; k++) assert.ok(TOGETHER.includes([as[i], as[k]].sort().join()), `${name}, button ${b}: ${as.join(' and ')}`); }
});
test('every verb of the street has a controller button in every layout', () => {
  for (const [name, list] of Object.entries(PAD_PRESETS)) for (const a of ['sprint', 'jump', 'use', 'vehicle', 'reload', 'melee', 'cover', 'crouch', 'lookBehind', 'lock', 'shoulderSwap', 'weaponSelect', 'inventory', 'map', 'pause']) assert.ok(list.some(([, x]) => x === a), `${name}: ${a}`);
});
