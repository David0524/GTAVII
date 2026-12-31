/**
 * No name that was given up may come back with a merge (oversight, 30 Dec 2026). The list is tests/oldNames.json, built by
 * narrative/tools/old_names.py from narrative/name_checks.json. Looks through the game's code, content, tools' word lists and pages.
 *   node --experimental-strip-types --test tests/oldNames.test.ts          (OLD_NAMES_ROOT=dir: look through another checkout)
 * A line that must keep one says so with the words: old-name-ok
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = process.env.OLD_NAMES_ROOT ?? join(HERE, '..');
const LOOK = ['src', 'content', 'tools', 'public', 'scripts', 'index.html'], KIND = /\.(ts|tsx|js|mjs|json|py|html|css|txt|csv|svg)$/, BIG = 8e6;
interface Old { was: string; now: string; whole: boolean }
const NAMES: Old[] = JSON.parse(readFileSync(join(HERE, 'oldNames.json'), 'utf8')).names;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "(?:\\\\?['’]|&#39;)?").replace(/&/g, '(?:&(?:amp;)?|AND|\\+)');
/** between two words: spaces, a line break, or the end of one string and the start of the next (a sign set in two lines) */
const GAP = '(?:\\s+|\\s*\\\\n\\s*|\\s*[/|]\\s*|[\'"`]\\s*,\\s*[\'"`])';
export function pattern(n: Old): RegExp {
  const words = n.was.split(/\s+/).map(esc).join(GAP);
  // an everyday word (Snapshot, Boone, Chess) counts only as a text of its own: 'BALLPARK', "Ballpark · June", never "ballpark figure"
  return n.whole ? new RegExp(`(['"\`>])(?:${words})(?=\\s*(?:\\1|<|·|\\\\n|\\|))`, 'g') : new RegExp(`(?<![\\w.:#-])(?:${words})(?![\\w])`, 'gi');
}
function* files(p: string): Generator<string> {
  if (!existsSync(p)) return;
  if (!/\.\w+$/.test(p) || (p.endsWith('.html') === false && !KIND.test(p))) { let L; try { L = readdirSync(p, { withFileTypes: true }); } catch { return; } for (const e of L) if (e.name !== 'node_modules' && e.name !== 'dist') yield* e.isDirectory() ? files(join(p, e.name)) : KIND.test(e.name) ? [join(p, e.name)] : []; return; }
  yield p;
}
const comment = /^\s*(?:\/\/|\*|\/\*|#)/;
export function hits(root: string): string[] {
  const out: string[] = [], P = NAMES.map((n) => ({ n, all: n.whole ? [pattern(n), pattern({ ...n, was: n.was.toUpperCase() })] : [pattern(n)], new: n.now.toLowerCase() }));
  for (const top of LOOK) for (const f of files(join(root, top))) {
    if (/oldNames|name_checks|[\\/]tests[\\/]|tools[\\/]shots/.test(relative(root, f))) continue; const text = readFileSync(f, 'utf8'); if (text.length > BIG) continue;
    const ends: number[] = []; const lineOf = (i: number) => { if (!ends.length) for (let k = text.indexOf('\n'); k >= 0; k = text.indexOf('\n', k + 1)) ends.push(k); let a = 0, b = ends.length; while (a < b) { const m = (a + b) >> 1; if (ends[m] < i) a = m + 1; else b = m; } return a; };
    const seen = new Set<string>();
    for (const { n, all } of P) for (const re of all) for (const m of text.matchAll(re)) {
      const k = lineOf(m.index!), from = k ? ends[k - 1] + 1 : 0, line = text.slice(from, ends[k] ?? text.length);
      if (comment.test(line) || /old-name-ok|"was":|"notes?":|"_note":/.test(line) || f.endsWith('brands.json') && /"now":/.test(line) || line.toLowerCase().includes(n.now.toLowerCase()) && n.now.toLowerCase().includes(n.was.toLowerCase())) continue;
      const key = `${relative(root, f)}:${k + 1}  ${n.was} -> ${n.now}`; if (!seen.has(key)) { seen.add(key); out.push(key); }
    }
  }
  return out;
}

test('the list finds what it should, and leaves everyday words alone', () => {
  const find = (was: string, s: string) => { const n = NAMES.find((x) => x.was.toLowerCase() === was.toLowerCase())!; return [n.was, n.was.toUpperCase()].some((w) => pattern({ ...n, was: w }).test(s)); };
  assert.ok(find('The Flat Patty', "sign: ['THE FLAT', 'PATTY']")); assert.ok(find('Ballpark', "'BALLPARK'"));
  assert.ok(!find('Ballpark', "'a ballpark is loud'")); assert.ok(!find('Snapshot', 'const snapshot = 1')); assert.ok(!find('Teletrack', 'interior.teletrack_x'));
});
test('no name that was given up is still in the game', () => {
  const h = hits(ROOT); assert.equal(h.length, 0, `${h.length} old name(s):\n${h.join('\n')}`);
});
