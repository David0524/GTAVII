/** Open umbrellas: a small upright shape, and people under one hold it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLEAR, CLOTHS, SHAPES, TINTS, umbrellaMesh } from '../src/characters/crowd/umbrella';
import { CROWD_SET, CORE_CLIPS } from '../src/characters/crowd/bake';
import { stateAction, withBag } from '../src/characters/crowd/CrowdRenderer';

test('an umbrella is small, upright, closed over the head and faces outward', () => {
  for (const cloth of SHAPES) {
  const m = umbrellaMesh(cloth), n = m.pos.length / 3; let top = -9, wide = 0;
  for (let v = 0; v < n; v++) { top = Math.max(top, m.pos[v * 3 + 1]); wide = Math.max(wide, Math.hypot(m.pos[v * 3], m.pos[v * 3 + 2])); }
  assert.ok(m.idx.length / 3 <= 216); assert.ok(top > 0.6 && top < 0.7); assert.ok(wide > 0.4 && wide < 0.55);
  // each triangle's winding agrees with its normals
  let off = 0; for (let t = 0; t < m.idx.length; t += 3) { const p = (k: number, c: number) => m.pos[m.idx[t + k] * 3 + c], e = [0, 1, 2].map((c) => p(1, c) - p(0, c)), f = [0, 1, 2].map((c) => p(2, c) - p(0, c)), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; let d = 0; for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) d += g[c] * m.nrm[m.idx[t + k] * 3 + c]; if (d < 0) off++; }
  assert.equal(off, 0);
  for (const c of CLOTHS) assert.ok(TINTS[c - 1]); for (const t of m.tint) assert.ok(t >= 1 && t <= TINTS.length);
  }
  assert.ok(CLOTHS.filter((c) => c === 1).length * 2 < CLOTHS.length + 1 && CLOTHS.filter((c) => c === CLEAR).length === 1);
});
test('people under an umbrella hold it, walking or standing, and drop the pose to run or fall', () => {
  const at = (speed: number, state = 'walk') => stateAction('general', { id: 1, x: 0, y: 0, z: 0, yaw: 0, speed, state, archetype: 'npc.commuter', variant: 0, umbrella: true } as never);
  assert.equal(at(1.3)?.crowd, 'walk_umb'); assert.equal(at(0)?.crowd, 'idle_umb'); assert.equal(at(3.5), null); assert.equal(at(0, 'down')?.crowd, 'down');
  for (const c of ['walk_umb', 'idle_umb']) { assert.ok(CORE_CLIPS.has(c)); assert.ok(CROWD_SET.some((d) => d.name === c)); }
});
test('a bag in the right hand never goes to the face', () => {
  assert.equal(withBag('smoke', true), 'no'); assert.equal(withBag('hail', true), 'no'); assert.equal(withBag('walk_sip', true), 'tuck'); assert.equal(withBag('walk_umb', true), 'tuck');
  assert.equal(withBag('smoke', false), null); assert.equal(withBag('walk', true), null); assert.equal(withBag(undefined, true), null);
});
