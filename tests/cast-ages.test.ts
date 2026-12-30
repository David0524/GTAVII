/**
 * Nobody in the game is under 25, and no line about the strip, the clubs or the movie houses leaves an age in doubt.
 * Reads every json in content/ and every copy of the cast and archetypes under src/, so a merge that brings back an
 * old age or an old copy fails here. Narrative's own check (narrative/tools/cast.py --check) applies the same rule.
 * If this fails, take content/ from the narrative branch and refresh the copies in src/characters/test/fixtures from it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const MIN_AGE = 25, YEAR = 1974;
const YOUNG = /\((1\d|2[0-4])(, adult)?\)|\b(1\d|2[0-4])[- ]years?[- ]old|\bteen(s|agers?)?\b|\bschool(boy|girl)s?\b|\bchildren\b|\bstudents?\b|\b(stock|bus|shoeshine|delivery|news) ?boys?\b|\bin college\b|\byoung(er)? (man|men|woman|women|lady|ladies|mothers?|waiter|person)\b/i;
/** a rule that forbids children, or the real brand a parody is based on, is not a person */
const YOUNG_OK = /\bno (readable faces|child|children)|adults only|content rule|children's (shoes|clothes)/i;
/** a horse in side/garden_runaway.json is the one "girl" left */
const GIRL = /\bgirl(s|ie|ies)?\b/i, GIRL_OK = (file: string, s: string) => file.endsWith('garden_runaway.json') && s.includes("That's my girl. Now the sugar");

function jsonIn(dir: string, want: (f: string) => boolean, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) jsonIn(p, want, out); else if (p.endsWith('.json') && want(p)) out.push(p);
  }
  return out;
}

export function agesUnder25(file: string, doc: unknown): string[] {
  const bad: string[] = [];
  const walk = (x: unknown, who: string, key: string): void => {
    if (typeof x === 'string') {
      const y = YOUNG.exec(x);
      if (y && !YOUNG_OK.test(x)) bad.push(`${file} ${who}.${key}: "${y[0]}" makes someone under ${MIN_AGE}`);
      if (GIRL.test(x) && !GIRL_OK(file, x)) bad.push(`${file} ${who}.${key}: says "girl": ${x.slice(0, 80)}`);
    } else if (Array.isArray(x)) x.forEach((v) => walk(v, who, key));
    else if (x && typeof x === 'object') {
      const o = x as Record<string, unknown>, id = String(o.id ?? o.name ?? who);
      if (typeof o.age === 'number' && o.age < MIN_AGE) bad.push(`${file} ${id}: age ${o.age} is under ${MIN_AGE}`);
      if (typeof o.born === 'number' && o.born > YEAR - MIN_AGE) bad.push(`${file} ${id}: born ${o.born} is under ${MIN_AGE} in ${YEAR}`);
      if (Array.isArray(o.ageRange) && typeof o.ageRange[0] === 'number' && o.ageRange[0] < MIN_AGE) bad.push(`${file} ${id}: ageRange starts at ${o.ageRange[0]}`);
      for (const [k, v] of Object.entries(o)) walk(v, id, k);
    }
  };
  walk(doc, '', '');
  return bad;
}

test('nobody in content/ or in a copy of the cast is under 25', () => {
  const files = [...jsonIn('content', () => true), ...jsonIn('src', (f) => /cast|archetype/i.test(f))];
  assert.ok(files.length > 100, 'run from the repository root');
  const bad = files.flatMap((f) => agesUnder25(f.replaceAll('\\', '/'), JSON.parse(fs.readFileSync(f, 'utf8'))));
  assert.deepEqual([...new Set(bad)], []);
});

test('the rule catches an old age, birth year, range and wording', () => {
  const hits = agesUnder25('x.json', [{ id: 'a', age: 24 }, { id: 'b', born: 1955 }, { id: 'c', ageRange: [18, 40] }, { id: 'd', build: 'Lean (19, adult)' }, { id: 'e', text: 'Every girl on Eighth' }]);
  assert.equal(hits.length, 5);
  assert.deepEqual(agesUnder25('x.json', [{ id: 'a', age: 25, born: 1949, ageRange: [25, 60], text: "You never stopped, kid. Lonnie's boys." }]), []);
});
