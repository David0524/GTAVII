import test from 'node:test'; import assert from 'node:assert/strict';
import { gustAt, stepPaper, windiness, type Paper } from '../src/world/gusts';
const paper = (): Paper => ({ x: 0, y: 0, z: 0, dx: 1, dz: 0, v: 0, vy: 0, side: 0, roll: 0, yaw: 0, seed: 0.3 });
const run = (strength: number, wet: number) => { const p = paper(); let top = 0; for (let t = 0; t < 120; t += 1 / 60) { stepPaper(p, 1 / 60, gustAt(t, p.x, p.z, strength), wet, 0, { x: 0.9, z: 0.35 }); top = Math.max(top, p.y); assert.ok(p.y >= 0 && Number.isFinite(p.x)); assert.equal(p.z, 0); } return { x: p.x, top }; };
test('paper lies still on a calm day, tumbles along its street on a windy one, and sticks when wet', () => { assert.ok(run(0, 0).x < 0.5); const w = run(0.9, 0); assert.ok(w.x > 15 && w.x < 400 && w.top > 0.1, JSON.stringify(w)); assert.ok(run(0.9, 0.8).x < 0.5); });
test('a storm is windier than any plain day', () => { for (const d of ['1974-06-21', '1974-07-04', '1974-08-19']) { const w = windiness(d, 0, 0); assert.ok(w >= 0.15 && w <= 0.7); assert.ok(windiness(d, 1, 1) > w); } });
