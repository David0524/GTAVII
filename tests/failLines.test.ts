/** What is said on a fail and on a retry: the step's own lines first, then the lead's, none twice until all are heard. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { draw, failLine, failReason, retryLine, type FailsFile, type Heard } from '../src/mission/failLines';
import { MissionRuntime, type MissionDef, type MissionHost, type NarrativeState } from '../src/mission/MissionRuntime';
import { Places } from '../src/mission/places';

const L = (id: string) => ({ id, text: id, speaker: 'char.t' }), F: FailsFile = {
  reasons: { lost: 'You lost them.', '{who} went down': '{who} went down.', '{who} died': '{who} is dead.', timeout: 'You ran out of time.' },
  own: { 'm#a': { fail: [L('f1'), L('f2')], retry: [L('r1')], hurt: [L('h1')] }, 'm#c': { fail: [L('c1')] } },
  pools: { 'char.t': { fail: { lost: [L('p1'), L('p2'), L('p3')], late: [L('late')], photo: [L('ph')], spotted: [L('sp')] }, retry: { any: [L('any')], combat: [L('hit')] } } },
  street: { down: [L('d1'), L('d2')], arrested: [L('j')] },
};
const say = (o: Partial<Parameters<typeof failLine>[1]>, heard: Heard = {}) => failLine(F, { at: 'm#a', type: 'chase', reason: 'lost', lead: 'char.t', n: 1, ...o }, heard, () => 0)?.id ?? null;

test('which line: own first and second, then the pool of its kind; a death gets none', () => {
  assert.deepEqual([say({}), say({ n: 2 }), say({ n: 3 })], ['f1', 'f2', 'p1']);
  assert.deepEqual([say({ at: 'm#x', reason: 'timeout' }), say({ at: 'm#x', type: 'photo', reason: 'Spotted' }), say({ at: 'm#x', reason: 'Spotted' }), say({ at: 'm#x', reason: 'Mayhew died' }), say({ at: 'm#x', lead: 'char.nobody' })], ['late', 'ph', 'sp', null, null]);
  assert.deepEqual([say({ reason: 'Wasted' }), say({ reason: 'Arrested' }), say({ reason: 'Wasted', type: 'combat', at: 'm#c' }), say({ reason: 'Wasted', type: 'combat', at: 'm#c', n: 2 }), say({ at: null, reason: 'Wasted' })], ['d1', 'j', 'c1', 'd1', 'd1'], 'down in a fight: the other man has the word');
  const r = (o: object) => retryLine(F, { at: 'm#a', type: 'chase', lead: 'char.t', n: 1, ...o }, {}, () => 0)?.id; assert.deepEqual([r({}), r({ n: 2 }), r({ n: 2, type: 'combat' })], ['r1', 'any', 'hit']);
});

test('the one he protects is hurt: that line and not the crew\'s; without one, the step\'s own', () => {
  assert.deepEqual([say({ reason: 'Mrs. Pruitt got hurt' }), say({ reason: 'Mrs. Pruitt got hurt', n: 2 }), say({ reason: 'Mrs. Pruitt got hurt', at: 'm#c' })], ['h1', 'f2', 'c1']);
});

test('a pool is heard to its end before any line comes again, and never one twice running', () => {
  const heard: Heard = {}, pool = [L('1'), L('2'), L('3'), L('4')]; let last = ''; for (let round = 0; round < 50; round++) { const got = pool.map(() => draw(pool, 'k', heard, Math.random)!.id); assert.equal(new Set(got).size, round === 0 ? 4 : new Set(got).size); assert.notEqual(got[0], last); for (let i = 1; i < 4; i++) assert.notEqual(got[i], got[i - 1]); last = got[3]; }
  const a: Heard = {}; draw(pool, 'k', a, () => 0); assert.equal(draw(pool, 'k', JSON.parse(JSON.stringify(a)), () => 0)!.id, '2', 'a save remembers');
});

test('the reason on the card, in words', () => { assert.deepEqual(['lost', 'Mayhew went down', 'Mayhew died', 'Wasted', 'The cab is wrecked'].map((r) => failReason(F, r)), ['You lost them.', 'Mayhew went down.', 'Mayhew is dead.', 'Wasted', 'The cab is wrecked']); });

test('in the runner: failed twice and tried again, each says its line; the third time the pool', () => {
  const said: string[] = [], cards: (string | undefined)[] = [], st: NarrativeState = { act: 1, flags: {}, missions: {}, relationships: {} };
  const def = { id: 'm', title: 'M', start: { type: 'auto' }, checkpoints: ['a'], objectives: [{ id: 'a', type: 'chase', text: 'x' }] } as unknown as MissionDef;
  const host = { player: () => ({ x: 0, z: 0, lead: 'char.t', inCar: false, interior: null }), clock: () => ({ minutes: 1, date: '1974-06-24' }), state: () => st, say: async (l: { id: string }) => { said.push(l.id); }, objective() {}, notify() {}, discover() {}, addMoney() {}, missionEnd: (e: { reason?: string }) => cards.push(e.reason), fails: F } as unknown as MissionHost;
  const rt = new MissionRuntime(host, new Places([] as never, new Map(), new Map()), new Map([['m', def]]), [], new Map());
  rt.begin(def); rt.fail('lost'); assert.ok(rt.retry()); rt.fail('lost'); assert.ok(rt.retry()); rt.fail('lost');
  assert.deepEqual(said.slice(0, 4), ['f1', 'r1', 'f2', 'any']); assert.match(said[4], /^p\d$/); assert.deepEqual(cards, ['You lost them.', 'You lost them.', 'You lost them.']);
  rt.fail('Wasted'); assert.match(said[5], /^d\d$/, 'no job on: the street has the word');
});

const file = `${process.env.STORY_CONTENT ?? 'content'}/fails.json`;
test('narrative\'s file: every step it names exists, and every lead has every pool', { skip: !fs.existsSync(file) && 'this content has no fails.json yet' }, () => {
  const f = JSON.parse(fs.readFileSync(file, 'utf8')) as FailsFile, C = file.replace('/fails.json', ''), steps = new Set<string>();
  for (const d of ['missions', 'side']) for (const n of fs.readdirSync(`${C}/${d}`)) { const m = JSON.parse(fs.readFileSync(`${C}/${d}/${n}`, 'utf8')); for (const o of m.objectives ?? []) steps.add(`${m.id}#${o.id}`); }
  assert.deepEqual(Object.keys(f.own!).filter((k) => !steps.has(k)), []); assert.equal(Object.keys(f.pools!).length, 3);
  for (const p of Object.values(f.pools!)) { for (const k of ['lost', 'spotted', 'photo', 'late']) assert.ok(p.fail![k].length > 1, k); for (const k of ['any', 'combat']) assert.ok(p.retry![k].length > 1, k); }
});
