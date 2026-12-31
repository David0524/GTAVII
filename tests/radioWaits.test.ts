import test from 'node:test'; import assert from 'node:assert/strict'; import { Dispatch } from '../src/audio/world/dispatch';
test('the police radio waits while the story speaks (M1: a car went for coffee over Mrs. Pruitt)', () => {
  const D = Object.create(Dispatch.prototype) as Record<string, unknown> & { update(): void }, sent: string[] = []; let talk = true, now = 100;
  Object.assign(D, { env: { live: true, ctx: { get currentTime() { return now; } }, rng: { range: () => 30, next: () => 0.5 } }, queue: [{ text: 'coffee', queuedAt: 99, priority: 1 }], openReports: new Set(), hotUntil: 0, nextIdle: 0, busyUntil: 0, speaking: false, stats: { dropped: 0 }, echoes: [], waits: () => talk, transmit: async (l: { text: string }) => { sent.push(l.text); } });
  D.update(); assert.deepEqual(sent, []); talk = false; now = 101; D.update(); assert.deepEqual(sent, ['coffee']);
});
