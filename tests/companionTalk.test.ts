import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { CompanionTalk, type CompanionFile } from '../src/engine/companionTalk';
const file = JSON.parse(readFileSync('content/companions.json', 'utf8')) as CompanionFile, KEY = 'mission.dusk_on_broadway#o2';
const walk = (dist: (t: number) => number, secs: number, o = {}) => { const c = new CompanionTalk(file, () => 0.3), out: [number, string][] = []; for (let t = 0; t < secs; t += 0.2) { const q = c.update(t, KEY, dist(t), { quiet: false, ...o }); if (q) out.push([t, q.id]); } return out; };
test('110 m the wrong way: Mayhew says so at 40 m and again at 80, never the same line twice in a row', () => { const s = walk((t) => 200 + 1.5 * t, 73); assert.ok(s.length >= 2 && s.length <= 3, JSON.stringify(s)); assert.ok(s[0][0] > 26 && s[0][0] < 29); for (let i = 1; i < s.length; i++) assert.notEqual(s[i][1], s[i - 1][1]); });
test('nothing on the right way, standing about, on the way back, with a chase on, or over a line that is being spoken', () => {
  assert.equal(walk((t) => 300 - t, 120).length, 0); assert.equal(walk(() => 300, 120).length, 0); assert.equal(walk((t) => (t < 20 ? 200 + 1.5 * t : 230 - t), 60).length, 0); assert.equal(walk((t) => 200 + 2 * t, 90, { chased: true }).length, 0); assert.equal(walk((t) => 200 + 2 * t, 90, { quiet: true }).length, 0);
});
test('strangers hit: a word, at most one in twelve seconds and three a minute; elsewhere nothing', () => {
  const c = new CompanionTalk(file, () => 0.5), out: number[] = []; c.update(0, KEY, 100, { quiet: false }); for (let t = 0; t < 58; t += 0.2) { if (Math.round(t * 5) % 10 === 0) c.hit(t); const q = c.update(t, KEY, 100, { quiet: false }); if (q) { out.push(t); assert.equal(q.who, 'char.carl_mayhew'); } } assert.equal(out.length, 3, JSON.stringify(out)); for (let i = 1; i < out.length; i++) assert.ok(out[i] - out[i - 1] >= 11.9);
  const d = new CompanionTalk(file); d.hit(1); assert.equal(d.update(2, 'mission.hack#o3', 100, { quiet: false }), null);
});

test('a shop: one word, not twice in a minute; the talk that waited goes on with a word; the hour is spoken of once each, close by, and never too late', () => {
  const c = new CompanionTalk(file, () => 0.3), at = (t: number, minutes = 1200, o = {}) => c.update(t, KEY, 100, { quiet: false, minutes, far: 3, ...o });
  at(0); c.stop(1); assert.match(at(2)!.id, /^s/); c.stop(20); assert.equal(at(21), null); c.stop(70); assert.match(at(71)!.id, /^s/); assert.match(c.resume()!.id, /^r/);
  assert.equal(at(80, 1439), null); assert.equal(at(81, 5, { far: 20 }), null); assert.equal(at(82, 6)!.id, 'l1'); assert.equal(at(83, 60), null); assert.equal(at(84, 130, { quiet: true }), null); assert.equal(at(85, 245)!.id, 'l3'); assert.equal(at(86, 300), null);
});
