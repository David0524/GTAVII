import test from 'node:test';
import assert from 'node:assert/strict';
import { createFightCam } from '../src/engine/fightCam';
const me = { x: 0, y: 0, z: 0 }, off = (yaw: number, f: { x: number; z: number }) => Math.abs(Math.atan2(Math.sin(Math.atan2(-f.x, -f.z) - yaw), Math.cos(Math.atan2(-f.x, -f.z) - yaw)));
test('the gunman behind him at the start of the fight is in the picture within a second and a half (M1)', () => {
  const c = createFightCam(), foe = { x: 0.5, y: 0, z: 3 }; let yaw = 0; assert.ok(off(yaw, foe) > 2.5); for (let i = 0; i < 90; i++) yaw = c.update(1 / 60, { yaw, looked: 9, me, foes: [foe] }) ?? yaw; assert.ok(off(yaw, foe) < 0.4, `${off(yaw, foe)}`); assert.ok(off(yaw, foe) > 0.1, 'beside him, not behind his head');
});
test('his own hand on the camera wins; an aim, a car and another floor leave it alone; nobody left: nothing', () => {
  const c = createFightCam(), foe = { x: 0, y: 0, z: -3 }; assert.equal(c.update(0.1, { yaw: 0, looked: 0, me, foes: [foe] }), null); foe.z = 3; for (let i = 0; i < 20; i++) assert.equal(c.update(0.1, { yaw: 0, looked: 0.1, me, foes: [foe] }), null);
  assert.notEqual(c.update(0.1, { yaw: 0, looked: 2, me, foes: [foe] }), null); assert.equal(c.update(0.1, { yaw: 0, looked: 2, me, foes: [foe], busy: true }), null); assert.equal(c.update(0.1, { yaw: 0, looked: 2, me, foes: [{ x: 0, y: 6, z: 3 }] }), null); assert.equal(c.update(0.1, { yaw: 0, looked: 2, me, foes: [] }), null);
});
test('two of them, one in the picture and not at arm\'s length: it stays', () => { const c = createFightCam(), foes = [{ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: 6 }]; c.update(0.1, { yaw: 0, looked: 9, me, foes }); for (let i = 0; i < 20; i++) assert.equal(c.update(0.1, { yaw: 0, looked: 9, me, foes }), null); });
test('a column before the gunman, and then the lead himself: it goes to a side from which he is to be seen, and stays there', () => {
  const c = createFightCam(), foe = { x: 0, y: 0, z: -3 }, sides = [0.6, -0.6, 1.15], asked: number[] = []; let yaw = 0;
  const go = (looked = 9) => c.update(1 / 60, { yaw, looked, me, foes: [{ ...foe }], side: (_f, bad) => { const k = sides.find((s) => !bad.includes(s)) ?? 0; asked.push(k); return k; }, shown: () => yaw < -0.5 });
  for (let i = 0; i < 180; i++) yaw = go() ?? yaw; assert.deepEqual(asked, [0.6, -0.6]); assert.ok(Math.abs(yaw + 0.6) < 0.08, `${yaw}`); const at = yaw; for (let i = 0; i < 120; i++) yaw = go() ?? yaw; assert.equal(yaw, at);
});
test('no side shows him: it stays where he is in the picture; two that did not hold what they promised are enough', () => {
  const c = createFightCam(); let yaw = 0, n = 0, moved = 0; for (let i = 0; i < 60 * 6; i++) { const y = c.update(1 / 60, { yaw, looked: 9, me, foes: [{ x: 0, y: 0, z: -3 }], side: (_f, bad) => { n++; return [0.6, -0.6, 1.1, -1.1, 0.3][bad.length]; }, shown: () => false }); if (y !== null) { yaw = y; moved = i; } }
  assert.ok(n <= 4, `${n}`); assert.ok(moved < 60 * 6, `${moved}`);
  const d = createFightCam(); for (let i = 0; i < 300; i++) assert.equal(d.update(1 / 60, { yaw: 0.2, looked: 9, me, foes: [{ x: 0, y: 0, z: -3 }], side: () => null, shown: () => false }), null);
});
test('in the first moment his hand on the mouse does not stop it; later it does', () => {
  const c = createFightCam(); let yaw = 0; const f = { x: 0, y: 0, z: 3 }, go = () => c.update(1 / 60, { yaw, looked: 0, me, foes: [{ ...f }] }); for (let i = 0; i < 90; i++) yaw = go() ?? yaw; assert.ok(off(yaw, f) < 0.4); f.z = -3; for (let i = 0; i < 90; i++) assert.equal(go(), null);
});
test('the side is chosen by what stands there: a column to the right of the gunman sends it left; walls all round: none', async () => {
  const { fightSide, hides } = await import('../src/engine/sceneFrame'); const foe = { x: 0, y: 0, z: -4 };
  const post = (px: number, pz: number, r: number) => (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => { const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, t = (px - x) * ux + (pz - z) * uz, off = Math.abs((px - x) * uz - (pz - z) * ux); if (off > r) return null; const h = t - Math.sqrt(r * r - off * off); return h > 0 && h < len * L ? h / L : null; };
  const open = fightSide(() => null, me, foe, 0, [], 0.45)!; assert.ok(Math.abs(open) <= 0.8); const cam = { x: Math.sin(open) * 2.6 + Math.cos(open) * 0.45, z: Math.cos(open) * 2.6 - Math.sin(open) * 0.45 }; assert.ok(!hides(cam, me, foe));
  for (const s of [1, -1]) { const k = fightSide(post(s * 1.1, 1.4, 0.5), me, foe, 0, [], 0)!; assert.ok(k * s < 0, `column on ${s}: ${k}`); }
  assert.equal(fightSide(() => 0.3, me, foe, 0), null);
});
