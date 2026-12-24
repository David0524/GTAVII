/**
 * Whatever ships from outside has a line in the credits (content/credits.json, built by narrative/tools/credits.py). Fails when a library that
 * the game imports, a font, or any file under public/ has no row in `covers`, or when the credit line a row points to is gone.
 *   node --test tests/credits-cover.test.ts
 */
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const C = JSON.parse(fs.readFileSync(path.join(root, 'content/credits.json'), 'utf8')) as {
  covers: { files: { path: string; line: string }[]; libraries: Record<string, string> };
  sections: { title: string; lines: { role?: string; text: string; required?: string }[] }[];
};
const shown = C.sections.flatMap((s) => s.lines.map((l) => l.text));
const credited = (line: string): boolean => line.startsWith('ours: ') || shown.some((t) => t.includes(line));
const walk = (dir: string): string[] => (fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`])) : []);
/** Built copies in git-ignored folders (public/content) are not ours to credit twice. Outside a git checkout everything counts. */
const ignored = (files: string[]): Set<string> => { const r = spawnSync('git', ['check-ignore', '--stdin'], { cwd: root, input: files.join('\n'), encoding: 'utf8' }); return new Set(r.status === 0 ? r.stdout.split('\n').filter(Boolean) : []); };

test('every shipped file has a credit line, or a row that says it is ours', () => {
  const rows = C.covers.files.map((r) => ({ ...r, rx: new RegExp(`^(?:${r.path})`) })), missing = new Set<string>();
  const files = walk('public'), skip = ignored(files);
  for (const f of files.filter((x) => !skip.has(x))) {
    if (path.basename(f).startsWith('.')) continue;
    const row = rows.find((r) => r.rx.test(f));
    if (!row) missing.add(`${f}: no row in COVER (narrative/tools/credits.py)`);
    else if (!credited(row.line)) missing.add(`${f}: no credit line says "${row.line}"`);
  }
  assert.deepEqual([...missing].slice(0, 20), []);
});

test('every library the game imports has a credit line', () => {
  const used = new Map<string, string>();
  for (const f of walk('src')) {
    if (!/\.(ts|js|mts)$/.test(f) || /\/tests?\//.test(f) || /\.test\./.test(f)) continue;
    const code = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of code.matchAll(/^\s*(?:import|export)\s(?!type\b)[^;'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s*['"]([^'"]+)['"]/gm)) {
      const id = m[1] ?? m[2] ?? m[3];
      if (/^(\.|\/|node:|virtual:)/.test(id)) continue;
      used.set(id.startsWith('@') ? id.split('/').slice(0, 2).join('/') : id.split('/')[0], f);
    }
  }
  const missing = [...used].filter(([lib]) => !C.covers.libraries[lib] || !credited(C.covers.libraries[lib])).map(([lib, f]) => `${lib} (${f})`);
  assert.deepEqual(missing, []);
});
