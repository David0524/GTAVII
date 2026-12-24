/** Cutscene face light: on the source's side, in front of the face, brighter for darker skin and the same at any exposure. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { faceEV, faceLights, keyAngle, faceTarget, skinOf, KEY_M, type Face } from '../src/cinematics/faceLight';

const face = (skin = 0.4, x = 0): Face => ({ eye: [x, 1.6, 0], fwd: [0, 1], skin });
const lens: [number, number, number] = [0.6, 1.6, 1.6], DEG = Math.PI / 180;
test('the key comes from the side the source is on, never flat on or behind', () => {
  for (const x of [-3, 3]) for (const z of [-4, 0.2, 3]) {
    const f = face(), a = keyAngle(f, lens, [x, 3, z]), k = faceLights([f], lens, a, [1, 0.8, 0.6], 1).key;
    assert.ok(Math.abs(a.az) >= 28 * DEG - 1e-9 && Math.abs(a.az) <= 58 * DEG + 1e-9);
    assert.equal(Math.sign(k.at[0]), z === -4 ? 1 : Math.sign(x), `source ${x},${z}`); assert.ok(k.at[2] > 0 && k.at[1] > 1.6);
    assert.ok(Math.abs(Math.hypot(k.at[0], k.at[1] - 1.6, k.at[2]) - KEY_M) < 1e-6);
  }
});
test('dark skin gets more light and still comes out darker; exposure cancels out', () => {
  const c = (skin: number, exp = 1) => faceLights([face(skin)], lens, { az: 0.7, el: 0.5 }, [1, 1, 1], exp).key.candela;
  const both = (k: number) => { const q = faceLights([face(k)], lens, { az: 0.7, el: 0.5 }, [1, 1, 1], 1); return q; }; assert.ok(both(0.06).key.candela > c(0.4) * 1.1 && both(0.06).fill.candela / both(0.06).key.candela > 1.8 * (both(0.4).fill.candela / both(0.4).key.candela), 'more of it from the fill'); assert.ok(both(0.06).key.colour[2] < 0.75 * both(0.4).key.colour[2], 'and warmer'); assert.ok(faceEV(0.05, false) > faceEV(0.05, true) && faceEV(0.45, true) === 0); assert.ok(faceTarget(0.06) < faceTarget(0.4) && faceTarget(0.06) > 0.28 * faceTarget(0.4));
  assert.ok(Math.abs(c(0.4, 2) * 2 - c(0.4, 1)) < 1e-9); assert.ok(skinOf('#3a2216') < 0.05 && skinOf('#d6b09a') > 0.4);
});
test('a two-shot is lit for the darker face, from the lens side', () => {
  const two = faceLights([face(0.4, -0.5), face(0.08, 0.5)], [0, 1.6, 3], { az: 0.6, el: 0.5 }, [1, 1, 1], 1);
  const pale = faceLights([face(0.4, -0.5), face(0.4, 0.5)], [0, 1.6, 3], { az: 0.6, el: 0.5 }, [1, 1, 1], 1);
  assert.ok(two.key.candela > pale.key.candela); assert.ok(two.key.at[2] > 0 && two.fill.at[2] > 0);
});
