/**
 * P0 2026-12-09: a dialogue line must never hold a mission (M1's first line froze on a voice promise that never
 * settled; a suspended AudioContext on iOS does the same to every line). Fake clock, fake audio that never resolves.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settleLine, LINE_SLACK } from '../src/engine/settleLine';

/** a virtual clock: sleep(ms) resolves when advance() passes it */
function clock() {
  let now = 0; const timers: { at: number; r: () => void }[] = [];
  return {
    sleep: (ms: number) => new Promise<void>((r) => { timers.push({ at: now + ms, r }); }),
    async advance(ms: number) { const end = now + ms; for (;;) { timers.sort((a, b) => a.at - b.at); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); now = t.at; t.r(); await new Promise((r) => setImmediate(r)); } now = end; },
    get now() { return now; },
  };
}
const never = () => new Promise<void>(() => {});
async function endsAt(p: Promise<string>, c: ReturnType<typeof clock>, stepMs = 50, maxMs = 60_000) {
  let done: string | null = null; void p.then((v) => { done = v; });
  for (let t = 0; t <= maxMs && done === null; t += stepMs) await c.advance(stepMs);
  return { how: done, at: c.now };
}

test('a voice that never settles: the line ends at reading time + slack (no clip length known)', async () => {
  const c = clock(), r = await endsAt(settleLine(never(), 3, undefined, c.sleep), c);
  assert.equal(r.how, 'cap'); assert.ok(r.at >= 3000 && r.at <= (3 + LINE_SLACK) * 1000 + 50, `ended at ${r.at} ms`);
});

test('a voice that never settles with a known clip length: capped at clip + slack', async () => {
  const c = clock(), r = await endsAt(settleLine(never(), 2, 4.2, c.sleep), c);
  assert.equal(r.how, 'cap'); assert.ok(r.at >= 4200 + LINE_SLACK * 1000 && r.at <= 4200 + LINE_SLACK * 1000 + 50, `ended at ${r.at} ms`);
});

test('a voice that rejects (decode/network error): the line ends at its reading time', async () => {
  const c = clock(), r = await endsAt(settleLine(Promise.reject(new Error('decode')), 2.5, 3, c.sleep), c);
  assert.equal(r.how, 'error'); assert.ok(r.at >= 2500 && r.at <= 2550, `ended at ${r.at} ms`);
});

test('no voice (missing bank, suspended context → audioPlay returned undefined): reading time', async () => {
  const c = clock(), r = await endsAt(settleLine(undefined, 1.8, undefined, c.sleep), c);
  assert.equal(r.how, 'reading'); assert.ok(r.at >= 1800 && r.at <= 1850);
});

test('a voice longer than the reading time is waited for (up to its cap); a short one still holds the reading time', async () => {
  const c = clock();
  const long = new Promise<void>((res) => { void c.sleep(3500).then(res); });
  const r1 = await endsAt(settleLine(long, 2, 3.5, c.sleep), c);
  assert.equal(r1.how, 'voice'); assert.ok(r1.at >= 3500 && r1.at <= 3550, `long voice ended at ${r1.at}`);
  const c2 = clock(), short = new Promise<void>((res) => { void c2.sleep(500).then(res); });
  const r2 = await endsAt(settleLine(short, 2, 0.5, c2.sleep), c2);
  assert.equal(r2.how, 'voice'); assert.ok(r2.at >= 2000 && r2.at <= 2050, `short voice held to reading time, ended at ${r2.at}`);
});
