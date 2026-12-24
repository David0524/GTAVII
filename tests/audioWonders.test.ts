import test from 'node:test'; import assert from 'node:assert/strict'; import { Wonders, hasDay, quarterStrokes, saxOn } from '../src/audio/world/wonders';
const X = [{ a: 'Broadway', b: 'West 34th Street', x: 0, z: 0, w: 20 }, { a: 'Madison Avenue', b: 'East 24th Street', x: 1000, z: 0, w: 20 }, { a: 'Broadway', b: 'West 28th Street', x: 0, z: 2000, w: 20 }, { a: '8th Avenue', b: 'West 38th Street', x: -900, z: 0, w: 20 }, { a: '7th Avenue', b: 'West 35th Street', x: -3000, z: 0, w: 20 }, { a: '8th Avenue', b: 'West 35th Street', x: -3200, z: 0, w: 20 }];
function world(at: [number, number], date = '1974-06-21', weekday = 5) {
  let t = 100; const played: { n: string; t: number; rate?: number }[] = [], stopped: string[] = [], state = { busy: false, power: 'on', rain: 0 };
  const env = { live: true, interior: null, ctx: { get currentTime() { return t; } }, clock: { minutes: 0, date, weekday, hour: 0 }, weather: { get rain() { return state.rain; } }, power: () => state.power, geo: { intersections: X }, canyon: { state: { kind: 'canyon', ax: 1, az: 0, width: 18 } }, bank: { groupsLoaded: new Set(['wonders', 'interior']), loadGroup: async () => {}, get: () => ({ duration: 26 }) }, vm: { listener: { position: [at[0], 1.6, at[1]] }, play: (o: { name: string }) => { played.push({ n: o.name, t }); return { stop: () => stopped.push(o.name) }; } }, oneShot: (n: string, o: { delay?: number; rate?: number }) => { played.push({ n, t: t + (o.delay ?? 0), rate: o.rate }); return { stop() {} }; } };
  const W = new Wonders(env as never); W.busy = () => state.busy;
  const run = (from: number, minutes: number) => { for (let m = 0; m < minutes; m += 0.05) { env.clock.minutes = (from + m) % 1440; t += 0.1; W.update(0.1); } }; return { W, run, played, stopped, state, env };
}
test('the tower: one to four strokes a second apart, then the hour after a pause', () => {
  assert.deepEqual(quarterStrokes(21 * 60 + 15).map((s) => s.t), [0]); assert.deepEqual(quarterStrokes(21 * 60 + 45).map((s) => s.t), [0, 1, 2]);
  const ten = quarterStrokes(22 * 60); assert.equal(ten.filter((s) => s.bell === 4).length, 10); assert.equal(ten[4].t, 5.5); assert.equal(+(ten[5].t - ten[4].t).toFixed(2), 1.3); assert.equal(quarterStrokes(0).filter((s) => s.bell === 4).length, 12); assert.equal(quarterStrokes(60).filter((s) => s.bell === 4).length, 1);
});
test('the smiths strike the hour by day, not after ten and not when the clock jumps', () => {
  const a = world([10, 10]); a.run(8 * 60 + 58, 4); assert.equal(a.played.length, 9); const b = world([10, 10]); b.run(23 * 60 + 58, 4); assert.equal(b.played.length, 0);
  const c = world([10, 10]); c.run(9 * 60 + 30, 1); c.run(15 * 60 + 5, 1); assert.equal(c.played.length, 0, 'a wait strikes nothing'); const d = world([600, 600]); d.run(8 * 60 + 58, 4); assert.equal(d.played.length, 0, 'too far off');
});
test('the tower rings on clear nights only', () => { const a = world([1000, 40]); a.run(21 * 60 + 14, 3); assert.equal(a.played.length, 1); const b = world([1000, 40]); b.state.rain = 0.5; b.run(21 * 60 + 14, 3); assert.equal(b.played.length, 0); const c = world([1000, 40]); c.run(14 * 60 + 14, 3); assert.equal(c.played.length, 0); });
test('the saxophone: once an evening, wrong until August 28, right that evening, then never', () => {
  assert.equal(saxOn('1974-08-27'), 'wrong'); assert.equal(saxOn('1974-08-28'), 'right'); assert.equal(saxOn('1974-08-29'), null);
  const heard = (date: string) => { const w = world([10, 1990], date); w.run(20 * 60 - 2, 44); return w.played.map((p) => p.n); };
  assert.deepEqual(heard('1974-08-28'), ['wonder.sax.right']); assert.deepEqual(heard('1974-08-29'), []); const june = ['1974-06-20', '1974-06-21'].map(heard); assert.deepEqual(june.flat(), ['wonder.sax.wrong'], 'every other evening');
});
test('it gives way: no start while busy, and one under way fades', () => {
  const d = ['1974-06-20', '1974-06-21'].find((x) => hasDay(x, 2, Math.floor(Date.parse('1974-08-28') / 864e5)))!; const a = world([10, 1990], d); a.state.busy = true; a.run(20 * 60, 30); assert.equal(a.played.length, 0);
  const b = world([10, 1990], d); b.run(20 * 60, 2); assert.equal(b.played.length, 1); b.state.busy = true; b.run(20 * 60 + 2, 1); assert.deepEqual(b.stopped, ['wonder.sax.wrong']);
});
test('sewing machines stop at noon, all at once, and start again at a quarter to one', () => { const a = world([-3100, 10]); a.run(11 * 60 + 55, 4); assert.deepEqual(a.played.map((p) => p.n), ['wonder.sewing']); a.run(11 * 60 + 59, 3); assert.equal(a.stopped.length, 1); a.run(12 * 60 + 40, 8); assert.equal(a.played.length, 2); });
test('eight fans, one after another, each on its own note; a pay phone rings eight times', () => {
  const a = world([500, 500]); a.W.powerFailed(); const f = a.played; assert.equal(f.length, 8); assert.equal(new Set(f.map((x) => x.rate)).size, 8); for (let i = 1; i < 8; i++) assert.ok(f[i].t > f[i - 1].t + 0.3); assert.equal(a.W.payPhone([0, 0, 0]).seconds, 44);
});
