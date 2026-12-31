/** "Mission passed" is on the screen for six seconds and then gone for good: the card for the next job waits for that. With 60 frames a second each frame put
 *  its end off anew, it stayed 'open' for ever, and nobody was told where the story goes on (31 Dec). */
import test from 'node:test'; import assert from 'node:assert/strict';
class Cls { set = new Set<string>(); add(...c: string[]) { c.forEach((x) => this.set.add(x)); } remove(...c: string[]) { c.forEach((x) => this.set.delete(x)); } contains(c: string) { return this.set.has(c); } toggle(c: string, on?: boolean) { (on ?? !this.set.has(c)) ? this.set.add(c) : this.set.delete(c); return true; } }
class El { classList = new Cls(); style: Record<string, string> & { setProperty(k: string, v: string): void } = Object.assign(Object.create({ setProperty() {} }), {}); dataset = {}; innerHTML = ''; set className(v: string) { this.classList.set = new Set(v.split(' ')); } get className() { return [...this.classList.set].join(' '); } addEventListener() {} appendChild() {} append() {} remove() {} querySelector() { return null; } querySelectorAll() { return []; } }
test('the end card goes once, however many frames there are', async () => {
  const g = globalThis as Record<string, unknown>; g.document = { createElement: () => new El(), body: new El(), documentElement: new El(), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, head: new El(), addEventListener() {} }; g.window ??= globalThis; g.requestAnimationFrame = (f: () => void) => setTimeout(f, 1);
  const { MissionCard } = await import('../src/ui/hud/MissionCard'); const c = new MissionCard(); c.show({ result: 'passed', title: 'Hack', cash: 40 } as never); assert.ok(c.open);
  for (let t = 0; t < 7; t += 0.1) c.update(0.1); for (let i = 0; i < 60; i++) { c.update(1 / 60); await new Promise((r) => setTimeout(r, 10)); } assert.equal(c.open, false, 'still open a while after its time');
});

test('a failed story job with Retry waits as long as he likes; a side job\'s card goes by itself', async () => {
  const { MissionCard } = await import('../src/ui/hud/MissionCard'); const input = { pressed: () => false, promptStyle: 'keyboard' };
  const up = async (side: boolean, secs: number) => { const c = new MissionCard(() => ({ input, retry: () => {}, skip: () => {} }) as never); c.show({ result: 'failed', title: 'The March', reason: 'Mrs. Pruitt got hurt.', canSkip: !side, ...(side ? { side: true } : {}) } as never); for (let t = 0; t < secs; t += 0.5) c.update(0.5); await new Promise((r) => setTimeout(r, 450)); return c.open; };
  assert.equal(await up(false, 600), true, 'ten minutes later'); assert.equal(await up(true, 30), false);
});
