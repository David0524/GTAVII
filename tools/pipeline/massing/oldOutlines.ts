/**
 * The ground outlines every changed building had before any of this (tests/fixtures/old_outlines.json), for tests/cityShapes.test.ts: a place of the
 * story was indoors before if it lay in one of them. Run it after a new batch: npx tsx tools/pipeline/massing/oldOutlines.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readChunk } from '../../../src/shared/chunkFormat';
type P = [number, number];
const BEFORE = '421f10356', root = path.resolve(import.meta.dirname, '../../..'), git = (...a: string[]) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 });
/** every building of the city before any of this that stands on the ground, by id, in world meters */
export function before(): Map<number, P[][]> {
  const out = new Map<number, P[][]>();
  for (const f of git('ls-tree', '--name-only', BEFORE, 'public/data/chunks/').toString().trim().split('\n')) {
    const b = git('show', `${BEFORE}:${f}`), [i, j] = path.basename(f, '.bin').split('_').map(Number), ox = (i + 0.5) * 200, oz = (j + 0.5) * 200;
    for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) if (q.minHeight < 2) out.set(q.id, q.rings.map((r) => Array.from({ length: r.length / 2 }, (_, k): P => [+(r[k * 2] + ox).toFixed(2), +(r[k * 2 + 1] + oz).toFixed(2)])));
  }
  return out;
}
if (process.argv[1]?.endsWith('oldOutlines.ts')) {
  const ids = new Set(fs.readdirSync(import.meta.dirname).filter((n) => n.endsWith('.json')).flatMap((n) => (JSON.parse(fs.readFileSync(path.join(import.meta.dirname, n), 'utf8')) as { buildings: { building: number }[] }).buildings.map((e) => e.building)));
  const out = Object.fromEntries([...before()].filter(([id]) => ids.has(id)));
  fs.writeFileSync(path.join(root, 'tests/fixtures/old_outlines.json'), JSON.stringify(out) + '\n'); console.log(`${Object.keys(out).length} old outlines`);
}
