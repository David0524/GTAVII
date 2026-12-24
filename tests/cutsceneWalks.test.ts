/** Every blocked cutscene passes the lint: marks on the street, walks that face where they go at a walking pace. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { lintAll } from '../tools/ui/cineLint';
import { Timeline } from '../src/cinematics/Timeline';
import { faceThePath, legs } from '../tools/ui/walks';

test('no laid-out cutscene has a lint error', () => {
  const bad = Object.entries(lintAll()).flatMap(([id, is]) => is.filter((i) => i.level === 'error').map((i) => `${id} ${i.shot} [${i.rule}] ${i.text}`));
  assert.deepEqual(bad, []);
});
test('a walk faces its path, then turns at the mark; standing keys are untouched', () => {
  const k = faceThePath([{ t: 0, x: 0, z: 0, heading: 3 }, { t: 3, x: 0, z: -4, heading: 1.5 }], 6);
  assert.deepEqual(k.map((q) => [q.t, q.heading]), [[0, 0], [3, 0], [3.5, 1.5]].map(([t, h]) => [t, h || k[0].heading])); assert.ok(legs(k).every((l) => l.off < 0.01));
  const still = [{ t: 0, x: 1, z: 1, heading: 1 }, { t: 2, x: 1, z: 1, heading: 2 }]; assert.deepEqual(faceThePath(still, 4), still);
});
test('a scene whose blend to play would cross a wall keeps its own camera to the end', () => {
  const tl = new Timeline({ id: 'cut.x', shots: [{ id: 's1', type: 'wide', durationSec: 4, camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1, pos: [5, 40, 5], look: [6, 40, 5] }, { t: 4, pos: [5, 40, 6], look: [6, 40, 6] }] } }] } as never, () => null, (s) => s);
  const gp = { pos: [5, 2, 20] as [number, number, number], look: [5, 2, 10] as [number, number, number], fov: 60 };
  assert.equal(tl.camera(0, gp).pos[1], 2); assert.equal(tl.camera(0, { ...gp, apart: true }).pos[1], 40);
});
test('a last shot holds its framing and moves into play only at its end', () => {
  const k = { pos: [5, 2, 5], look: [6, 2, 5] }, tl = new Timeline({ id: 'cut.x', shots: [{ id: 's1', type: 'wide', durationSec: 5, camera: { toGameplay: true, keys: [{ t: 0, ...k }, { t: 5, ...k }] } }] } as never, () => null, (s) => s);
  const gp = { pos: [5, 2, 9] as [number, number, number], look: [5, 2, 0] as [number, number, number], fov: 60 };
  assert.equal(tl.camera(3.7, gp).pos[2], 5); assert.ok(tl.camera(4.6, gp).pos[2] > 5); assert.ok(Math.abs(tl.camera(4.999, gp).pos[2] - 9) < 0.05);
});
test('a held beat: silent lines wait for it, a clip starts at once and only its subtitle waits', () => {
  const sc = { id: 'cut.x', shots: [{ id: 's1', type: 'wide', durationSec: 6, dialogue: [{ ref: 'dlg.x#a', beat: 1 }] }] } as never, line = () => ({ id: 'a', speaker: 'char.x', text: 'No.' }) as never;
  const quiet = new Timeline(sc, line, (s) => s).lines[0], said = new Timeline(sc, line, (s) => s, new Map(), () => null, () => undefined, () => false, () => 1.8).lines[0];
  assert.ok(Math.abs(quiet.t0 - 1.3) < 1e-6 && quiet.clip === undefined); assert.ok(Math.abs(said.t0 - 1.3) < 1e-6 && Math.abs(said.clip! - 0.3) < 1e-6 && said.t1 > said.t0);
});
