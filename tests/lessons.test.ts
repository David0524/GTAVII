import test from 'node:test';
import assert from 'node:assert/strict';
import { Judge, LESSON, LESSONS, wordsOf, keyName, needs, type Sense } from '../src/ui/lessons';
const S = (o: Partial<Sense> = {}): Sense => ({ busy: false, inCar: false, inHand: 60, stillView: 0, hasMoved: true, jobNear: false, bleeding: false, calm: 99, weapons: 0, gun: false, empty: false, cash: 5, jobDone: false, otherLead: false, canTravel: true, lost: 0, ...o });
const run = (j: Judge, sec: number, s: Sense) => { const seen: string[] = []; for (let t = 0; t < sec; t += 0.25) { j.tick(0.25, s); const c = j.cur?.verb ?? ''; if (c && seen[seen.length - 1] !== c) seen.push(c); } return seen; };
test('one card at a time, and 20 s of peace before the next', () => { const j = new Judge(); j.need('sprint'); j.need('crouch'); assert.deepEqual(run(j, 9.5, S()), ['sprint']); assert.equal(j.cur, null); assert.deepEqual(run(j, 15, S()), []); j.need('cover'); assert.deepEqual(run(j, 8, S()), ['cover']); });
test('danger does not wait its turn', () => { const j = new Judge(); j.need('sprint'); run(j, 10, S()); assert.deepEqual(run(j, 1, S({ bleeding: true })), ['wound']); });
test('nothing over a voice; the card waits with its clock stopped', () => { const j = new Judge(); j.need('melee'); assert.equal(j.tick(0.25, S({ busy: true })), false); run(j, 30, S({ busy: true })); assert.equal(j.cur, null); assert.deepEqual(run(j, 1, S()), ['melee']); });
test('what he has done he is not told, and doing it closes the card', () => { const j = new Judge(); j.did('move'); assert.deepEqual(run(j, 5, S({ hasMoved: false })), []); j.need('sprint'); run(j, 1, S()); assert.equal(j.cur!.verb, 'sprint'); j.did('sprint'); assert.equal(j.cur, null); });
test('no driving card on foot, no cover card in a car', () => { const j = new Judge(); j.need('drive'); assert.deepEqual(run(j, 5, S()), []); const q = new Judge(); q.need('cover'); assert.deepEqual(run(q, 5, S({ inCar: true })), []); });
test('a moment that has passed is dropped', () => { const j = new Judge(); j.need('sprint'); run(j, 9.5, S()); j.need('pick_up'); assert.deepEqual(run(j, 40, S()), []); });
test('each once; again after ten minutes at the soonest, three times in all', () => { const j = new Judge(); let n = 0; for (let k = 0; k < 40 * 60; k += 5) { j.need('cover'); n += run(j, 5, S()).length ? 1 : 0; } assert.ok(j.met.cover.n <= 3); const q = new Judge(); q.need('cover'); run(q, 10, S()); q.need('cover'); assert.deepEqual(run(q, 60, S()), []); void n; });
test('the subway and a cab are taught once they can be ridden', () => { assert.deepEqual(run(new Judge(), 2, S({ verb: 'subway', canTravel: false })), []); assert.deepEqual(run(new Judge(), 2, S({ verb: 'subway' })), ['subway']); });
test('every card can come up: by its moment here, or by name from gameplay and the missions', () => {
  const here = new Set([S({ hasMoved: false }), S({ stillView: 9 }), S({ verb: 'talk' }), S({ verb: 'usePhone' }), S({ verb: 'use', label: 'Take the elevator' }), S({ verb: 'use', label: 'Go in · Feld' }), S({ verb: 'use', label: 'Sleep' }), S({ verb: 'payOff' }), S({ verb: 'surrender' }), S({ verb: 'subway' }), S({ verb: 'cabIn' }), S({ verb: 'photo' }), S({ weapons: 2 }), S({ gun: true }), S({ gun: true, empty: true }), S({ lost: 40 }), S({ jobDone: true }), S({ otherLead: true }), S({ bleeding: true })].flatMap(needs));
  const byName = ['sprint', 'alt_talk', 'melee', 'heavy', 'guard', 'disarm', 'cover', 'drive', 'witness', 'heat', 'crouch', 'pick_up', /* missions */ 'wait', 'enter_car', 'follow', 'exit'];
  assert.deepEqual(LESSONS.map((l) => l.verb).filter((v) => !here.has(v) && !byName.includes(v)), []);
});
test('keys are named as they are printed, and a missing one leaves the touch line', () => {
  assert.equal(keyName('ControlLeft'), 'Ctrl'); assert.equal(keyName('ShiftLeft'), 'Shift'); assert.equal(keyName('LMB'), 'left mouse button');
  assert.equal(wordsOf(LESSON.get('sprint')!, 'keys', () => 'Shift')[0], 'Hold Shift to run.'); assert.equal(wordsOf(LESSON.get('sprint')!, 'pad', () => null)[0], LESSON.get('sprint')!.touch);
  for (const l of LESSONS) for (const on of ['keys', 'pad', 'touch'] as const) for (const w of wordsOf(l, on, () => 'X')) assert.ok(!/[{}]/.test(w ?? ''), l.verb);
});

test('a new step takes the last one\'s card with it, and leaves one the moment itself asks for', () => {
  const calm: Sense = { busy: false, inCar: false, inHand: 60, stillView: 0, hasMoved: true, jobNear: true, bleeding: false, calm: 99, weapons: 1, gun: false, empty: false, cash: 5, jobDone: false, otherLead: false, canTravel: false, lost: 0 };
  const j = new Judge(); j.step(['wait']); j.need('wait'); assert.ok(j.tick(0.25, calm)); assert.equal(j.cur?.verb, 'wait');
  j.step(['melee']); assert.equal(j.cur, null, 'the card about waiting is gone');
  const k = new Judge(); k.step(['wound']); assert.ok(k.tick(0.25, { ...calm, bleeding: true })); assert.equal(k.cur?.verb, 'wound'); k.step([]); assert.equal(k.cur?.verb, 'wound', 'he still bleeds');
});
