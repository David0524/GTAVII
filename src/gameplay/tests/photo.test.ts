import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { carBetween, judgePhoto } from '../missions/photo';

type V3 = [number, number, number];
const cam = (dir: V3 = [0, 0, -1]) => ({ origin: [0, 1.5, 0] as V3, dir });
const at = (m: Record<string, V3>) => (id: string) => (m[id] ? { id, pos: m[id] } : null);
const open = () => true;

test('a picture: in frame, big enough, in sight; everyone asked for', () => {
  const o = { subject: 'a', minScreenFraction: 0.06 };
  assert.equal(judgePhoto(o, cam(), at({ a: [0, 0, -10] }), open), null);
  assert.equal(judgePhoto(o, cam(), at({}), open), 'gone');
  assert.equal(judgePhoto(o, cam(), at({ a: [0, 0, 10] }), open), 'frame', 'behind him');
  assert.equal(judgePhoto(o, cam(), at({ a: [12, 0, -10] }), open), 'frame', 'off to the side');
  assert.equal(judgePhoto(o, cam(), at({ a: [0, 0, -24] }), open), null); assert.equal(judgePhoto(o, cam(), at({ a: [0, 0, -27] }), open), 'far');
  assert.equal(judgePhoto(o, cam(), at({ a: [0, 0, -10] }), () => false), 'blocked');
  assert.equal(judgePhoto({ ...o, with: 'b' }, cam(), at({ a: [0, 0, -10], b: [30, 0, -10] }), open), 'frame', 'both have to be in it');
  assert.equal(judgePhoto(o, cam([1, 0, 0]), at({ a: [10, 0, 0] }), open), null, 'any way he turns'); assert.equal(judgePhoto(o, cam([0, -0.9, -0.4]), at({ a: [0, 0, -10] }), open), 'frame', 'the camera at his feet');
});

test('the objective: offered on the context button only when it would work, taken by pressing it', () => {
  const r = rig(), body = { pos: () => [0, 0, -40] as V3, yaw: () => 0 }; let where: V3 = [0, 0, -40]; body.pos = () => where;
  assert.equal(r.g.beginPhoto({ subject: 'char.lisle', minScreenFraction: 0.06 }), false, 'not here yet'); r.g.bindCast('char.lisle', body);
  assert.ok(r.g.beginPhoto({ subject: 'char.lisle', minScreenFraction: 0.06 })); assert.ok(r.g.photoReady()); assert.notEqual(r.g.contextAction()?.kind, 'photo');
  const said: string[] = []; r.g.on('notice', (e) => { if (/^photo/.test(e.kind)) said.push(e.kind + (e.why ? ` ${e.why}` : '')); });
  assert.equal(r.g.takePhoto(), false); where = [0, 0, -12]; r.step(0.1); assert.equal(r.g.contextAction()?.kind, 'photo'); r.g.doContextAction();
  assert.equal(r.g.photoState(), 'taken'); assert.deepEqual(said, ['photoMissed far', 'photoTaken']); assert.ok(!r.g.photoReady());
});

test('too close, face to face: he notices; behind his back, or from further off, he does not', () => {
  const run = (yaw: number, z: number, secs = 23) => { const r = rig(); r.g.bindCast('char.wurtz', { pos: () => [0, 0, z], yaw: () => yaw }); r.g.beginPhoto({ subject: 'char.wurtz', spottedM: 8 }); r.step(secs); return r.g.photoState(); };
  // he came to where the player stood: some seconds to step away before it counts
  assert.equal(run(Math.PI, -4, 3), 'pending'); assert.equal(run(0, -4, 3), 'pending');
  assert.equal(run(Math.PI, -5), 'spotted'); assert.equal(run(0, -5), 'pending'); assert.equal(run(Math.PI, -12), 'pending');
});

test('a bus or a van between them is in the picture and he is not; over a car\'s roof he is seen; one beside the line, or behind him, is no matter (M5: the hotel across Seventh Avenue)', () => {
  const eye: [number, number, number] = [0, 2.2, 0], man: [number, number, number] = [0, 1.3, -12], has = (x: number, z: number, vclass: string, yaw = Math.PI / 2) => carBetween(eye, man, [{ x, y: 0, z, yaw, vclass }]);
  assert.equal(has(0, -6, 'bus'), true); assert.equal(has(0, -6, 'van'), true); assert.equal(has(0, -3, 'sedan'), false, 'over the roof'); assert.equal(has(0, -15, 'bus'), false, 'behind him'); assert.equal(has(6, -6, 'bus'), false); assert.equal(has(3, -6, 'bus', 0), false, 'parked along the line'); assert.equal(has(3, -6, 'bus'), true, 'across it');
});
