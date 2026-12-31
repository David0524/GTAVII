import test from 'node:test'; import assert from 'node:assert/strict';
import { BAKERS } from '../src/audio/synth/bake';
import { MENU_SOUNDS, MenuRules } from '../src/audio/ui/menu';

const SR = 48000, take = (n: string, k: number) => BAKERS[`ui.menu.${n}`].bake(1974 + k * 7919, SR), gain = (n: string) => BAKERS[`ui.menu.${n}`].gain ?? 1;
/** Energy in dB as played (all takes together). */
const energy = (n: string) => { let e = 0; const v = BAKERS[`ui.menu.${n}`].variants ?? 1; for (let k = 0; k < v; k++) for (const x of take(n, k)) e += (x * gain(n)) ** 2; return 10 * Math.log10(e / v); };
/** Center of gravity of the spectrum, from zero crossings weighted by energy: the mean square of the slope over that of the wave. */
const center = (n: string) => { const x = take(n, 0); let a = 0, b = 0; for (let i = 1; i < x.length; i++) { a += (x[i] - x[i - 1]) ** 2; b += x[i] ** 2; } return Math.sqrt(a / b) * SR / (2 * Math.PI); };

test('menu: are short, finite, start at once and end in silence', () => {
  for (const n of MENU_SOUNDS) for (let k = 0; k < (BAKERS[`ui.menu.${n}`].variants ?? 1); k++) {
    const x = take(n, k), pk = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); assert.equal(x.every(Number.isFinite), true, n); assert.ok(x.length / SR < 0.4, n); assert.ok(pk > 0.3); assert.ok(pk <= 0.81);
    assert.ok(x.findIndex((v) => Math.abs(v) > pk * 0.1) / SR < 0.01, `${n} starts`); assert.ok(Math.abs(x[x.length - 1]) < 0.002);
  }
});
test('menu: move is almost silent beside choose; back is lower, duller and softer than choose', () => {
  assert.ok(energy('choose') - energy('move') > 14); assert.ok(energy('choose') - energy('settle') > 8);
  assert.ok(energy('back') < energy('choose')); assert.ok(center('back') < center('choose')); assert.ok(center('move') > center('choose'));
});
test('menu: never plays the same take twice running, and runs softer while held down', () => {
  let s = 7; const r = new MenuRules(() => (s = (s * 16807) % 2147483647) / 2147483647); let old = -1, t = 1; const g: number[] = [];
  for (let i = 0; i < 200; i++) { const a = r.ask('move', t += 0.09, 4)!; assert.notEqual(a.take, old); assert.ok(a.take < 4); old = a.take; g.push(a.gain); }
  assert.equal(g[0], 1); assert.equal(g[10], 0.5);
});
test('menu: the stronger sound speaks when several arrive together', () => {
  const r = new MenuRules(); assert.ok(r.ask('open', 1, 3)); assert.equal(r.ask('move', 1.01, 4), null); assert.ok(r.ask('settle', 1.62, 4));
  assert.ok(r.ask('move', 2, 4)); assert.equal(r.ask('move', 2.02, 4), null); assert.equal(r.ask('settle', 2.05, 4), null); assert.ok(r.ask('choose', 2.06, 3)); assert.equal(r.ask('close', 2.1, 3), null);
});
