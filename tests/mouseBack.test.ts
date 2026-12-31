import test from 'node:test';
import assert from 'node:assert/strict';
import { MouseBack } from '../src/ui/mouseBack';
const rig = () => { const m = new MouseBack(), s = { free: true, held: true, kbm: true }; let asked = 0, yes = true; return { s, set yes(v: boolean) { yes = v; }, get asked() { return asked; }, run(t: number) { for (let i = 0; i < t * 20; i++) m.update(0.05, s, () => { asked++; if (yes) s.held = true; }); } }; };
test('a screen closes and nothing follows, or a film does: the mouse is back at once, asked for once', () => {
  const r = rig(); r.run(1); assert.equal(r.asked, 0); r.s.free = r.s.held = false; r.run(5); assert.equal(r.asked, 0, 'not while the screen has it'); r.s.free = true; r.run(0.1); assert.equal(r.asked, 1); assert.ok(r.s.held); r.run(5); assert.equal(r.asked, 1);
});
test('from a controller to the keyboard; refused after Esc: asked again, but not for ever; let go by the player in play: not taken from him', () => {
  const r = rig(); r.run(1); r.s.kbm = r.s.held = false; r.run(2); r.s.kbm = true; r.run(0.1); assert.equal(r.asked, 1);
  const q = rig(); q.yes = false; q.run(0.1); q.s.free = q.s.held = false; q.run(1); q.s.free = true; q.run(1.2); assert.ok(q.asked >= 2); q.run(20); assert.equal(q.asked, 5);
  const e = rig(); e.run(1); e.s.held = false; e.run(5); assert.equal(e.asked, 0);
});
