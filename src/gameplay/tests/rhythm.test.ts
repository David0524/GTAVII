import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rhythm, chart, RHYTHM } from '../arcade/rhythm';
import { Rng } from '../core/rng';
import { rig } from './harness';

const play = (r: Rhythm, jitter: number, rng = new Rng(1), skip = 0) => {
  for (const n of r.notes) {
    if (rng.next() < skip) continue;
    r.press(n.t + rng.range(-jitter, jitter));
    if (n.kind === 'hold') r.release((n.end ?? n.t) + rng.range(-jitter, jitter));
  }
  r.tick(r.length + 1);
  return r.result();
};

test('rhythm: the chart has the three phases (taps, holds, syncopated rollers) at 96 BPM', () => {
  const c = chart();
  const by = (p: string) => c.filter((n) => n.phase === p);
  assert.ok(by('cut').length >= 14 && by('cut').every((n) => n.kind === 'tap'));
  assert.ok(by('wash').length >= 4 && by('wash').every((n) => n.kind === 'hold' && n.end! > n.t));
  assert.ok(by('set').length > by('cut').length, 'half-beats in the set');
  assert.ok(Math.abs(c[1].t - c[0].t - 60 / RHYTHM.bpm) < 1e-9);
});

test('rhythm: on the beat is an A, loose is a B or C, doing nothing still finishes (no fail)', () => {
  const tight = play(new Rhythm('touch'), 0.03);
  assert.equal(tight.grade, 'A'); assert.equal(tight.miss, 0);
  const loose = play(new Rhythm('touch'), 0.12, new Rng(2));
  assert.ok(loose.grade !== 'A', JSON.stringify(loose));
  const idle = new Rhythm('touch'); idle.tick(idle.length + 1);
  assert.ok(idle.over); assert.equal(idle.result().grade, 'C'); assert.equal(idle.result().miss, idle.notes.length);
  // touch is more forgiving than a pad for the same hands
  const t = play(new Rhythm('touch'), 0.09, new Rng(5)), p = play(new Rhythm('pad'), 0.09, new Rng(5));
  assert.ok(t.score > p.score);
});

test('rhythm: a calibrated offset fixes a laggy screen; the facade reports the grade when the song ends', () => {
  const lag = 0.12;
  const raw = new Rhythm('touch'); const cal = new Rhythm('touch', lag);
  for (const r of [raw, cal]) { for (const n of r.notes) { r.press(n.t + lag); if (n.kind === 'hold') r.release((n.end ?? n.t) + lag); } r.tick(r.length + lag + 1); }
  assert.ok(cal.result().score > raw.result().score);
  const g = rig(); g.g.setContext({ device: 'touch' });
  const s = g.g.startRhythm();
  const notes: any[] = []; g.g.on('notice', (e: any) => { if (e.kind === 'rhythmDone') notes.push(e); });
  for (const n of s.notes) { g.g.rhythmPress(n.t); if (n.kind === 'hold') g.g.rhythmRelease(n.end!); }
  const res = g.g.rhythmTick(s.length + 0.5)!;
  assert.equal(res.grade, 'A'); assert.equal(notes.length, 1);
});
