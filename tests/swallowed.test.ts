/** A comment put into the middle of a line takes the rest of the line with it, and nothing complains: Teddy no longer turned to whoever spoke to him, and a
 *  block forgot when it had last been wronged (both 24 Dec). No comment ends in a statement after its closing bracket. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
test('no comment has swallowed code', () => {
  const bad: string[] = [], walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.ts')) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
    // code; // (words) more = code;
    if (/^\s*[^\s/*].*[;{}] \/\/ \(.*\)\.? [A-Za-z_$][\w$.]*(\([^)]*\)|(\.[\w$]+)* [-+*]?= .*);\s*(\/\/.*)?$/.test(l)) bad.push(`${p}:${i + 1}`); }); } };
  walk('src'); assert.deepEqual(bad, []);
});
