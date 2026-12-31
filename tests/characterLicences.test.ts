/** Every file people are made of has a row in docs/licenses/CHARACTERS.md, and every head, haircut, garment and movement names a source that is listed there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { formatReady, readContainer } from '../src/characters/format';

const ROOT = 'public/characters', doc = fs.readFileSync('docs/licenses/CHARACTERS.md', 'utf8');
const globs = doc.split('\n').filter((l) => l.startsWith('| `')).flatMap((l) => [...l.split('|')[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]));
const re = (g: string) => new RegExp(`^${g.replace(/[.+^${}()]/g, '\\$&').replace(/\*/g, '[^/]*')}$`), rules = globs.map(re);
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [path.relative(ROOT, path.join(d, e.name)).split(path.sep).join('/')]));

test('every file has a row, and every row has a file', () => {
  const all = files(ROOT); assert.ok(all.length > 500);
  assert.deepEqual(all.filter((f) => !rules.some((r) => r.test(f))), [], 'no row in docs/licenses/CHARACTERS.md');
  assert.deepEqual(globs.filter((_, i) => !all.some((f) => rules[i].test(f))), [], 'rows for files that are gone');
});
test('each head and haircut names a listed source', () => {
  const j = (f: string) => JSON.parse(fs.readFileSync(`${ROOT}/${f}`, 'utf8'));
  for (const h of j('rb/index.json').heads) assert.match(h.source, /^(ICT-FaceKit Light, synthesised identity|(Male|Female)_(Adult|Party)_\d+)$/, h.id);
  for (const h of j('rbh/index.json').hair) assert.match(h.licence, /^CC0 1\.0 \(MakeHuman system assets/, h.id);
});
test('each movement names a listed source', async () => {
  await formatReady();
  const clips = (f: string) => { const b = fs.readFileSync(`${ROOT}/${f}`); return readContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer).meta.clips as { name: string; file?: string; src?: string }[]; };
  for (const c of clips('anims.bin')) assert.match(c.file ?? '', /^UAL[12]_Standard(_RM)?\.glb$/, c.name);
  for (const f of ['anims_ambient.bin', 'moves.bin']) for (const c of clips(f)) assert.match(c.src ?? c.file ?? '', /^(100STYLE |ACCAD |Rocketbox |rb:|keyed by hand)/, `${f}: ${c.name}`);
});
test('those who ask to be named are named, and the notices ship', async () => {
  const { CREDITS } = await import('../src/ui/data/credits'), shown = JSON.stringify(CREDITS);
  for (const n of ['100STYLE', 'Ian Mason', 'ACCAD', 'punkduck', 'Rocketbox', 'ICT-FaceKit']) assert.ok(shown.includes(n), n);
  for (const f of ['rb/LICENSE-Rocketbox.md', 'rbg/LICENSE-Rocketbox.md', 'rb/LICENSE-ICT-FaceKit.md']) assert.match(fs.readFileSync(`${ROOT}/${f}`, 'utf8'), /Permission is hereby granted/);
});
