import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { US_WORDS, us } from '../core/usText';

/** ids, event names and data keys that stay as they are (not text the player reads); display goes through us() */
const ALLOW = [
  /'apologise'/, /'recognised'/, /'licence'/, /'tyres'/, /'work\.grey'/, /'grey'/, /'pinstripe grey'/, /'colour'/,
  /\$\{[a-zA-Z.?!()]*colour\}/,
  /^'\/content\//, // narrative's content paths (content/dialogue/…): file names, not text the player reads
];
const RE = new RegExp(`\\b(${Object.keys(US_WORDS).join('|')})\\b`, 'i');
const STR = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;

test('US spelling: no British word in a gameplay string literal unless it is a listed id (narrative usspell WORDS)', () => {
  const root = new URL('..', import.meta.url).pathname, hits: string[] = [];
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'tests' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.ts') && e.name !== 'usText.ts' ? [path.join(d, e.name)] : []);
  for (const f of walk(root)) fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const t = line.trim(); if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    for (const m of line.match(STR) ?? []) if (RE.test(m) && !ALLOW.some((a) => a.test(m))) hits.push(`${path.relative(root, f)}:${i + 1} ${m.slice(0, 80)}`);
  });
  assert.deepEqual(hits, []);
});

test('us(): whole words, case kept; display of a grey hat reads gray', () => {
  assert.equal(us('A grey Hat, Tyres, THEATRE; Apologise. greyhound'), 'A gray Hat, Tires, THEATER; Apologize. greyhound');
});

test('the clothing shop shows colours in US spelling (the id stays: renderer and saves key on it)', async () => {
  const { rig } = await import('./harness');
  const r = rig(); const g = r.g;
  for (const shop of g.reg.shops.keys()) {
    const v = g.clothingView(shop);
    for (const p of v.pieces) for (const c of p.colours as { colour: string; label: string }[]) assert.equal(c.label, us(c.colour));
  }
  assert.equal(us('pinstripe grey'), 'pinstripe gray');
});
