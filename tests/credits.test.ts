import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREDITS, CLOSING, closingFor } from '../src/ui/data/credits';
import fs from 'node:fs';
import { CHARACTER_CREDITS_HTML } from '../src/characters/credits';

const shown = CREDITS.flatMap((c) => c.lines.map((l) => `${l.role ?? ''} ${l.text}`)).join('\n');

test('every CC-BY work the characters credit ("title" by author) is in the in-game credits (licence obligation)', () => {
  const works = [...CHARACTER_CREDITS_HTML.matchAll(/"([^"]+)" by ([A-Za-z0-9_]+)/g)].map((m) => [m[1], m[2]]);
  assert.ok(works.length >= 2, 'expected the CC-BY works in CHARACTER_CREDITS_HTML');
  for (const [title, author] of works) {
    assert.ok(shown.includes(`"${title}"`), `missing "${title}"`);
    assert.ok(shown.includes(author), `missing ${author}`);
  }
  for (const lic of CHARACTER_CREDITS_HTML.matchAll(/CC BY( [0-9.]+)?/g)) assert.ok(shown.includes(lic[0]), `missing ${lic[0]}`);
  assert.ok(/modified/i.test(shown));
});

test('the MIT and Apache notices for what ships are named', () => {
  for (const n of ['ICT-FaceKit', 'Rocketbox', 'Basis Universal', 'three.js', 'Rapier', 'Kokoro']) assert.ok(shown.includes(n), n);
});

test('the screen shows every line a license asks for, whole', () => {
  const file = JSON.parse(fs.readFileSync('content/credits.json', 'utf8')) as { sections: { lines: { text: string; required?: string }[] }[]; texts: { name: string }[] };
  const need = file.sections.flatMap((s) => s.lines).filter((l) => l.required); assert.ok(need.length >= 5); for (const l of need) assert.ok(shown.includes(l.text), l.text);
  for (const f of ['src/ui/screens/FrontTabs.ts', 'src/ui/screens/EndRoll.ts']) assert.match(fs.readFileSync(f, 'utf8'), /CREDITS\.map\(\((\w)\) =>[\s\S]*esc\(l\.text\)/, `${f} prints each line's text as written`);
});
test('the license texts the credits promise can be opened', () => {
  const have = (JSON.parse(fs.readFileSync('public/data/ui/licences.json', 'utf8')) as { name: string; text: string }[]).filter((l) => l.text.length > 40).map((l) => l.name.toLowerCase()).join('\n');
  const words = (JSON.parse(fs.readFileSync('content/credits.json', 'utf8')) as { texts: { name: string }[] }).texts.map((t) => t.name); const missing = words.filter((w) => !w.toLowerCase().split(/[ ,/(]+/).filter((q) => q.length > 3).slice(0, 2).every((q) => have.includes(q))); assert.deepEqual(missing, []);
});
test('everybody has an ending, whichever way it went', () => { const all = closingFor(() => true), none = closingFor(() => false); assert.equal(all.length, CLOSING.length); assert.ok(none.length >= CLOSING.length / 2); });
