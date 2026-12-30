import test from 'node:test';
import assert from 'node:assert/strict';
import { JumpCover } from '../src/engine/jumpCover';

const rig = (enabled = true) => {
  const c = new Set<string>(), v = { classList: { add: (k: string) => void c.add(k), remove: (k: string) => void c.delete(k), contains: (k: string) => c.has(k) }, style: { transition: '' }, innerHTML: '' };
  return { v, up: () => c.has('on'), ui: (on: boolean) => { if (on) c.add('on'); else c.delete('on'); }, cover: new JumpCover(() => v, enabled, () => ({ hour: '8:15 P.M.', place: 'Bway <& 33rd' })) };
};
test('walking and driving never go black; a jump does at once, until it is lifted', () => {
  const { v, up, cover } = rig(); for (let x = 0; x < 300; x += 3) assert.equal(cover.frame({ x, z: 0 }, 'play'), false);
  assert.equal(cover.frame({ x: 900, z: 40 }, 'play'), true); assert.ok(up() && cover.on); assert.equal(v.style.transition, 'none'); assert.match(v.innerHTML, /8:15 P\.M\..*Bway &#60;&#38; 33rd.*vl-rule/); assert.ok(v.classList.contains('card'), 'a sign of life');
  assert.equal(cover.frame({ x: 900, z: 40 }, 'play'), false, 'once a jump'); cover.lift(); assert.ok(!up() && !cover.on && !v.classList.contains('card')); assert.equal(v.style.transition, '');
});
test('a save loaded from the pause menu is judged when play goes on', () => {
  const { up, cover } = rig(); cover.frame({ x: 0, z: 0 }, 'play'); cover.frame({ x: 0, z: 0 }, 'paused'); assert.equal(cover.frame({ x: 700, z: 0 }, 'paused'), false); assert.equal(up(), false);
  assert.equal(cover.frame({ x: 700, z: 0 }, 'play'), true); assert.ok(up());
});
test('a cutscene covers its own cuts', () => {
  const { up, cover } = rig(); cover.frame({ x: 0, z: 0 }, 'play'); cover.frame({ x: 800, z: 0 }, 'cutscene'); assert.equal(cover.frame({ x: 801, z: 0 }, 'play'), false); assert.equal(up(), false);
});
test("out of the title: UI's card stays UI's; a save from the list, which has none, is covered", () => {
  const a = rig(); a.cover.frame({ x: 0, z: 0 }, 'title'); a.ui(true); assert.equal(a.cover.frame({ x: 0, z: 0 }, 'play'), false); a.cover.lift(); assert.ok(a.up(), 'not ours to lift');
  const b = rig(); b.cover.frame({ x: 0, z: 0 }, 'title'); assert.equal(b.cover.frame({ x: 5, z: 0 }, 'play'), true);
});
test('?jumpcover=0', () => { const { up, cover } = rig(false); cover.frame({ x: 0, z: 0 }, 'play'); assert.equal(cover.frame({ x: 900, z: 0 }, 'play'), false); assert.equal(up(), false); });
test('the card names the corner he arrived at, once that is known', () => {
  let place = 'E 23rd St'; const parts: Record<string, { style: { transform: string }; textContent: string }> = Object.fromEntries(['.vl-hour', '.vl-place', '.vl-rule i'].map((q) => [q, { style: { transform: '' }, textContent: '' }]));
  const { v } = rig(), cover = new JumpCover(() => Object.assign(v, { querySelector: (q: string) => parts[q] }), true, () => ({ hour: '8:15 P.M.', place }));
  cover.frame({ x: 0, z: 0 }, 'play'); cover.frame({ x: 900, z: 0 }, 'play'); cover.progress(0.5); assert.equal(parts['.vl-place'].textContent, 'E 23rd St'); place = 'W 34th St'; cover.progress(0.6);
  assert.equal(parts['.vl-place'].textContent, 'W 34th St'); assert.equal(parts['.vl-rule i'].style.transform, 'scaleX(0.600)');
});
