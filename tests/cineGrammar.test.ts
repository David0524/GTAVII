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
  assert.equal(kindOf('medium close'), 'mcu'); assert.equal(kindOf('close'), 'close'); assert.equal(kindOf('over-the-shoulder'), 'ots'); assert.equal(kindOf('establishing aerial (crane down)'), 'wide');
  assert.ok(Math.abs(lensFov(50) - 27) < 0.1);
});

import { Timeline } from '../src/cinematics/Timeline';
test('a held set-up after a long blend from gameplay stays put (no spline bulge)', () => {
  const hold: [number, number, number] = [-245, 2.56, -681.9], look: [number, number, number] = [-267, 8.4, -686.3];
  const tl = new Timeline({ id: 't', shots: [{ id: 's1', durationSec: 5, camera: { fromGameplay: true, keys: [{ t: 0, pos: [0, 0, 0], look: [0, 0, 0] }, { t: 1.3, pos: hold, look, lensMm: 32 }, { t: 5, pos: hold, look, lensMm: 32, ease: 'linear' }] } }] });
  const p = tl.camera(2.8, { pos: [-2, 3, -19], look: [-2, 1.6, -25], fov: 55 });
  assert.ok(Math.hypot(p.pos[0] - hold[0], p.pos[2] - hold[2]) < 0.01, `camera drifted to ${p.pos}`);
});

test('two-card subtitles split by character share', async () => {
  const { subtitleCard } = await import('../src/cinematics/subtitles');
  const pre = ['First card line one,', 'and line two.', 'Second card, short.'];
  assert.equal(subtitleCard(pre.slice(0, 2), 0.9).index, 0);
  assert.deepEqual(subtitleCard(pre, 0.1).lines, pre.slice(0, 2));
  assert.deepEqual(subtitleCard(pre, 0.95).lines, ['Second card, short.']);
  const share = 'First card line one, and line two.'.length / ('First card line one, and line two.'.length + 'Second card, short.'.length);
  assert.equal(subtitleCard(pre, share - 0.01).index, 0); assert.equal(subtitleCard(pre, share + 0.01).index, 1);
});

test('flag branches play only for their value (the finale\'s ending)', async () => {
  const { Timeline } = await import('../src/cinematics/Timeline');
  const sc = () => ({ id: 'f', shots: [{ id: 's1', durationSec: 2 }, { id: 'pub', durationSec: 3, showIf: { flag: 'ending', value: 'public' } }, { id: 'ash', durationSec: 4, showIf: { flag: 'ending', value: 'ashes' } }] });
  const ids = (end: string) => new Timeline(sc() as never, undefined, undefined, new Map(), undefined, (n) => (n === 'ending' ? end : undefined)).shots.map((s) => s.id);
  assert.deepEqual(ids('public'), ['s1', 'pub']);
  assert.deepEqual(ids('ashes'), ['s1', 'ash']);
  assert.deepEqual(new Timeline(sc() as never, undefined, undefined, 'all').shots.map((s) => s.id), ['s1', 'pub', 'ash']);
});
