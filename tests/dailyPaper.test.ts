import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paperFor, raceOf, type NewsPage, type PaperDeps } from '../src/engine/DailyPaper';
import { drawNumber } from '../src/gameplay/economy/gambling';

const pages = JSON.parse(readFileSync('content/newspapers.json', 'utf8')).pages as NewsPage[];
const names = JSON.parse(readFileSync('content/businesses.json', 'utf8')).businesses as { id: string; name: string }[];
const deps = (flags: string[] = [], day = 3): PaperDeps => ({ pages, nameOf: (id) => names.find((b) => b.id === id)!.name, flag: (f) => flags.includes(f), number: (k) => drawNumber(day + k, 99) });

test('every day of the story has a paper, dated that day, with a number, a race and no note to the writers in it', () => {
  for (let t = Date.UTC(1974, 5, 21); t <= Date.UTC(1974, 9, 1); t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10), n = paperFor({ date, minutes: 720 }, deps());
    assert.ok(n, date); assert.equal(n.id, `news.${date}`); assert.match(n.number.digits, /^\d \d \d$/); assert.equal(n.races.length, 1, date); assert.ok(n.stories.length >= 3);
    assert.doesNotMatch(JSON.stringify(n), /invented|\.json|biz\./);
  }
});
test('the ending decides the last page', () => {
  const at = { date: '1974-09-01', minutes: 720 };
  assert.equal(paperFor(at, deps(['flag.ledger_burned']))!.headline, pages.find((p) => p.id === 'news.w11_ledger_burned')!.headline);
  assert.equal(paperFor(at, deps())!.headline, pages.find((p) => p.id === 'news.w10')!.headline);
});
test("before 5 in the morning it is yesterday's paper, with its own number", () => {
  const late = paperFor({ date: '1974-06-24', minutes: 1000 }, deps([], 3))!, early = paperFor({ date: '1974-06-25', minutes: 100 }, deps([], 4))!;
  assert.deepEqual(early, late);
});
test('a race line is read, or left out', () => {
  assert.deepEqual(raceOf('Belmar Downs (invented): Tar Beach wins the third at 4-1'), [{ track: 'Belmar Downs', race: 3, winner: 'Tar Beach', odds: '4–1' }]);
  assert.deepEqual(raceOf('Rained out'), []); assert.deepEqual(raceOf(undefined), []);
});
