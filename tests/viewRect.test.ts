/** host.project's cached view rect: one layout read while nothing moves, and never a stale rect around a menu's scale. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewRect } from '../src/engine/viewRect';

test('the rect is kept while still, dropped on every signal, and read live under a menu and while it eases back', () => {
  const G = globalThis as any, keep = ['window', 'document', 'ResizeObserver', 'MutationObserver'].map((k) => [k, Object.getOwnPropertyDescriptor(G, k)] as const);
  const set = (k: string, v: unknown) => Object.defineProperty(G, k, { value: v, configurable: true, writable: true });
  try {
    let reads = 0, rect = { left: 0, top: 0, width: 800, height: 400 }, animations = 0, menu = false; const observed: (() => void)[] = [];
    const vv = new EventTarget(), win = Object.assign(new EventTarget(), { visualViewport: vv }), doc = Object.assign(new EventTarget(), { documentElement: {}, body: { classList: { contains: (c: string) => c === 'u-menu' && menu } } });
    class Obs { constructor(cb: () => void) { observed.push(cb); } observe() {} }
    set('window', win); set('document', doc); set('ResizeObserver', Obs); set('MutationObserver', Obs);
    const view = { parentElement: {}, getBoundingClientRect: () => { reads++; return { ...rect }; }, getAnimations: () => Array(animations).fill({}) };
    const v = viewRect(view as never), live = (n: number, note: string) => { const r0 = reads; for (let i = 0; i < 3; i++) assert.deepEqual(v.get(), rect, note); assert.equal(reads - r0, n, `${note}: ${reads - r0} reads`); };
    live(1, 'first'); live(0, 'still');
    const signals: [string, () => void][] = [['resize', () => win.dispatchEvent(new Event('resize'))], ['scroll', () => win.dispatchEvent(new Event('scroll'))], ['rotate', () => win.dispatchEvent(new Event('orientationchange'))],
      ['fullscreen', () => doc.dispatchEvent(new Event('fullscreenchange'))], ['pinch', () => vv.dispatchEvent(new Event('resize'))], ['pan', () => vv.dispatchEvent(new Event('scroll'))], ['canvas size', () => observed[0]()], ['class or style', () => observed[1]()], ['asked', () => v.invalidate()]];
    for (const [n, fire] of signals) { rect = { ...rect, left: rect.left + 1, width: rect.width + 2 }; fire(); live(1, n); live(0, `${n}, still`); }
    // a menu opens (the observer hasn't reported yet), scales the view, closes, and the view eases back
    const plain = rect; menu = true; rect = { left: -16, top: -8, width: 832, height: 416 }; live(3, 'menu');
    menu = false; animations = 1; live(3, 'easing back'); rect = { left: -8, top: -4, width: 816, height: 408 }; live(3, 'halfway');
    animations = 0; rect = plain; live(1, 'settled'); live(0, 'still again');
    rect = { left: 0, top: 0, width: 0, height: 0 }; v.invalidate(); live(3, 'not laid out yet');
  } finally { for (const [k, d] of keep) if (d) Object.defineProperty(G, k, d); else delete G[k]; }
});
