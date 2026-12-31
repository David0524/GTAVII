/** Before a leap the camera looks down into the shaft (M8). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEdgeLook, createTopView, edgeAhead, OWN, TILT, VIEW_S } from '../src/engine/edgeLook';

// the shaft beside the Arden: from the wing (x -933) west to the lower roof, camera yaw 90 degrees looks along -x
const gap = { kind: 'roof_gap', a: [-932.85, 17.1, -1285.8], b: [-935.6, 16, -1285.8], w: 24 }, W = Math.PI / 2, at = (x: number, y = 17.1, z = -1285) => ({ x, y, z });

test('the nearer he comes, facing it, the more it matters; not with his back to it, from the street, or past it', () => {
  assert.equal(edgeAhead(at(-926.5), W, gap), 0, 'too far off'); assert.ok(edgeAhead(at(-929.5), W, gap) > 0.3); assert.equal(edgeAhead(at(-931.5), W, gap), 1); assert.equal(edgeAhead(at(-934), W, gap), 1, 'over it');
  assert.equal(edgeAhead(at(-931.5), -W, gap), 0, 'his back to it'); assert.equal(edgeAhead(at(-931.5, -2), W, gap), 0, 'in the street below'); assert.equal(edgeAhead(at(-937, 16), W, gap), 0, 'over there'); assert.equal(edgeAhead(at(-931.5, 17.1, -1260), W, gap), 0, 'past the end of it');
});
test('the view tilts down on the run-up and is as before on the other side', () => {
  const c = createEdgeLook(); let pitch = -0.05; for (let i = 0; i < 90; i++) pitch += c.update(1 / 30, 9, at(-930 - Math.min(2, i / 30)), W, [gap]);
  assert.ok(pitch < -0.05 - TILT * 0.9, `${pitch}`); for (let i = 0; i < 120; i++) pitch += c.update(1 / 30, 9, at(-937, 16), W, [gap]); assert.ok(Math.abs(pitch + 0.05) < 0.01, `${pitch}`);
});
test('who looks down already is not tilted past the camera\'s limit, and comes back to where he was', () => {
  const c = createEdgeLook(); let pitch = -0.6; for (let i = 0; i < 90; i++) { pitch += c.update(1 / 30, 9, at(-931.5), W, [gap], pitch); assert.ok(pitch >= -1.1); } assert.ok(pitch < -1.05, `${pitch}`);
  for (let i = 0; i < 120; i++) pitch += c.update(1 / 30, 9, at(-937, 16), W, [gap], pitch); assert.ok(Math.abs(pitch + 0.6) < 0.01, `${pitch}`);
});
test('his own look is his: nothing is added, and nothing is taken back', () => {
  const c = createEdgeLook(); for (let i = 0; i < 60; i++) c.update(1 / 30, 9, at(-931.5), W, [gap]); assert.equal(c.update(1 / 30, 0, at(-931.5), W, [gap]), 0);
  let sum = 0; for (let t = 0.1; t < OWN - 0.2; t += 0.1) sum += c.update(0.1, t + 0.1, at(-931.5), W, [gap]); assert.equal(sum, 0);
});
test('no gap, no tilt: a stair, a ladder or a hatch on the way does nothing', () => { const c = createEdgeLook(); assert.equal(c.update(1, 9, at(-931.5), W, [{ ...gap, kind: 'hatch' }]), 0); assert.equal(c.update(1, 9, at(-931.5), W, null), 0); });

test('up on the roof the street below is shown once, for two seconds; not when he looks round himself, nor again after a Retry up there', () => {
  const c = createTopView(), p = { x: -928, y: 17.1, z: -1298 }, sweep = { x: -870, y: -1, z: -1329 }, run = (up: string | null, looked = 9) => { let n = 0; for (let t = 0; t < 5; t += 0.1) if (c.update(0.1, looked, up, sweep, p)) n++; return n / 10; };
  assert.equal(run(null), 0, 'on the stairs'); assert.ok(Math.abs(run('m8#4') - VIEW_S) < 0.15); assert.equal(run('m8#4'), 0, 'once'); assert.equal(run(null), 0); assert.equal(run('m8#4'), 0, 'not again');
  const d = createTopView(); assert.ok(d.update(0.1, 9, 'a', sweep, p)); assert.equal(d.update(0.1, 0, 'a', sweep, p), null, 'he looks round'); assert.equal(d.update(0.1, 9, 'a', sweep, p), null);
  const v = createTopView().update(0.1, 9, 'b', sweep, p)!; assert.ok(v.eye.z > -1297.8 && v.eye.y > p.y + 2, 'over the roof, behind her'); assert.ok(v.at.y < p.y - 2, 'and down into the street'); assert.equal(createTopView().update(0.1, 9, 'c', null, p), null, 'nobody there: nothing');
});
