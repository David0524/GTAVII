/**
 * US spelling in every string the player can read in the UI and cinematics (oversight, 3 Dec: "theater, color and tire
 * everywhere the player can read it"). The word list is narrative's (tests/fixtures/usspell_words.json, a copy of
 * narrative/tools/usspell.py WORDS). Checked: string literals and template text in src/ui and src/cinematics, and string
 * values in public/data/ui. Whole words only, so identifiers (subtitleSpeakerColours) and object keys pass.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const { words, allow } = JSON.parse(fs.readFileSync('tests/fixtures/usspell_words.json', 'utf8')) as { words: Record<string, string>; allow: string[] };
/** Real names keep their spelling: Centre Street is the street. */
const PROPER = /\bCentre (Street|St)\b/g;
const RX = new RegExp(`\\b(${Object.keys(words).filter((w) => !allow.includes(w)).sort((a, b) => b.length - a.length).join('|')})\\b`, 'i');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

/** String literals of a TS file, comments stripped (they're for us, not the player). */
function literals(src: string): string[] {
  const out: string[] = []; const s = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const rx = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g; let m: RegExpExecArray | null;
  while ((m = rx.exec(s))) out.push(m[1] ?? m[2] ?? m[3] ?? '');
  return out;
}
/** A template's text without its ${…} code (balanced braces), and without HTML attribute names/values in tags. */
function visible(l: string): string {
  let t = l, prev = '';
  while (t !== prev) { prev = t; t = t.replace(/\$\{[^{}]*\}/g, ' '); }
  return t.replace(/<[^>]*>/g, ' ');
}
function _unused(): string[] { const out: string[] = [];
  return out;
}
const values = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(values) : v && typeof v === 'object' ? Object.values(v).flatMap(values) : [];

test('UI and cinematics strings use US spelling', () => {
  const hits: string[] = [];
  for (const f of [...walk('src/ui'), ...walk('src/cinematics')].filter((f) => f.endsWith('.ts'))) {
    for (const l of literals(fs.readFileSync(f, 'utf8'))) {
      if (/^[\w.-]+$/.test(l) && !/\s/.test(l)) continue; // a bare token: an id, a key, a class name
      if (/=>|;\s*\n/.test(l)) continue; // code between two template literals, not text
      const m = RX.exec(visible(l).replace(PROPER, '')); if (m) hits.push(`${f}: "${m[0]}" in ${JSON.stringify(l.slice(0, 80))}`);
    }
  }
  for (const f of [...walk('public/data/ui'), ...walk('src/ui/data')].filter((f) => f.endsWith('.json'))) {
    for (const v of values(JSON.parse(fs.readFileSync(f, 'utf8')))) { const m = RX.exec(v); if (m) hits.push(`${f}: "${m[0]}" in ${JSON.stringify(v.slice(0, 80))}`); }
  }
  assert.deepEqual(hits, []);
});
