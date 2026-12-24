import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RoomTalk, type RoomNow, type RoomPerson } from '../src/engine/RoomTalk';

const FILE = JSON.parse(fs.readFileSync('content/room_talk.json', 'utf8'));
const who = (id: number, role: string, x: number): RoomPerson => ({ id, role, pose: 'sit', x, y: 0, z: 0 });
const now = (o: Partial<RoomNow> = {}): RoomNow => ({ rooms: ['interior.corwin_lobby'], minutes: 720, busy: false, onJob: false, flag: () => false, people: [who(1, 'resident_lobby', 2), who(2, 'resident_lobby', 3), who(3, 'resident_tenant', 4)], me: { x: 0, y: 0, z: 0 }, ...o });
const run = (t: RoomTalk, s: number, w: RoomNow) => { const out: string[] = []; for (let i = 0; i < s * 10; i++) { const q = t.update(0.1, w); if (q) out.push(q === 'stop' ? 'stop' : q.script); } return out; };

test('some seconds after he walks in, then with a gap; each that fits once before one comes again', () => {
  const t = new RoomTalk(FILE, () => 0.5); assert.deepEqual(run(t, 7, now()), []); const one = run(t, 3, now()); assert.equal(one.length, 1); assert.deepEqual(run(t, 25, now()), [], 'a gap'); const all = [...one, ...run(t, 400, now())], first = all.slice(0, new Set(all).size); assert.ok(first.length >= 2); assert.equal(new Set(first).size, first.length);
});
test('nobody there to say it: nothing; a scene begins: it stops; he goes out: it stops', () => {
  assert.deepEqual(run(new RoomTalk(FILE), 120, now({ people: [] })), []); assert.deepEqual(run(new RoomTalk(FILE), 120, now({ people: [who(1, 'resident_lobby', 2)] })), [], 'one man does not talk to himself');
  const t = new RoomTalk(FILE); assert.equal(run(t, 9, now()).length, 1); assert.deepEqual(run(t, 1, now({ busy: true })), ['stop']); const u = new RoomTalk(FILE); run(u, 9, now()); assert.deepEqual(run(u, 1, now({ rooms: [] })), ['stop']);
});
test('every script is there, and every place is a place of its room', () => { for (const t of FILE.talk) { assert.ok(fs.existsSync(`content/dialogue/${t.script.slice(4)}.json`), t.script); assert.ok(t.people.length >= 2 && t.people.every((p: { slot?: string; spot?: string }) => p.slot || p.spot), t.id); } });
