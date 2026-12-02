import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintAll } from '../tools/ui/cineLint';
import { solve, sideOf, kindOf, lensFov } from '../src/cinematics/grammar';

test('every laid-out cutscene passes the camera grammar (docs/CINE_LANGUAGE.md)', () => {
  const errs = Object.entries(lintAll()).flatMap(([id, is]) => is.filter((i) => i.level === 'error').map((i) => `${id} ${i.shot} [${i.rule}] ${i.text}`));
  assert.deepEqual(errs, []);
});

test('solve keeps the camera on the chosen side of the line and frames the subject', () => {
  const a: [number, number, number] = [0, 1.62, 0], b: [number, number, number] = [0, 1.62, -1.2];
  for (const kind of ['close', 'ots', 'medium', 'choice'] as const) for (const side of [1, -1] as const) {
    const k = solve(kind, a, b, side);
    assert.equal(sideOf({ x: a[0], z: a[2] }, { x: b[0], z: b[2] }, { x: k.pos[0], z: k.pos[2] }), side, `${kind} side ${side}`);
    assert.ok(Math.abs(k.pos[1] - 1.58) < 0.1, `${kind} at eye level`);
  }
  // a close on an 85 mm sits ~1.4-1.7 m from the face
  const c = solve('close', a, b, 1, 85); assert.ok(c.focusM! > 1.2 && c.focusM! < 2.2, `close distance ${c.focusM}`);
  assert.equal(kindOf('medium close'), 'close'); assert.equal(kindOf('over-the-shoulder'), 'ots'); assert.equal(kindOf('establishing aerial (crane down)'), 'wide');
  assert.ok(Math.abs(lensFov(50) - 27) < 0.1);
});
