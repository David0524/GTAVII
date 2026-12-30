import { test } from 'node:test'; import assert from 'node:assert/strict'; import { PAD_PRESETS } from '../src/input/Input';
const MENU = new Set(['confirm', 'back', 'navUp', 'navDown', 'navLeft', 'navRight', 'tabPrev', 'tabNext', 'skip', 'hud']);
/** one button, two verbs, on purpose: getting in is a use; the map's waypoint is only read on the map */
const TOGETHER = [['use', 'vehicle'], ['waypoint', 'reload'], ['waypoint', 'jump']].map((p) => p.sort().join());
test('no controller button does two things at once in play', () => {
  for (const [name, list] of Object.entries(PAD_PRESETS)) { const by = new Map<number, string[]>(); for (const [b, a] of list) if (!MENU.has(a)) by.set(b, [...(by.get(b) ?? []), a]);
    for (const [b, as] of by) for (let i = 0; i < as.length; i++) for (let k = 0; k < i; k++) assert.ok(TOGETHER.includes([as[i], as[k]].sort().join()), `${name}, button ${b}: ${as.join(' and ')}`); }
});
