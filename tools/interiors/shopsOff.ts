/**
 * Take the generated shops and lobbies out of buildings whose new front has its own glass and mapped rooms (story rooms stay).
 * Edits public/data/interiors/index.json in place, on any branch; run it in the merge that brings the front in, not before.
 *   npx tsx tools/interiors/shopsOff.ts 3975 1227 …
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex;
for (const a of process.argv.slice(2)) {
  const b = I.b.find((q) => (q as unknown[])[0] === +a) as unknown[] | undefined; if (!b) { console.log(`${a}: no such building`); process.exitCode = 1; continue; }
  let n = 0, stay = 0; for (const u of b[14] as number[][]) { if (I.kinds[u[0]] === 'hero') stay++; else if (!(u[11] & GONE)) { u[11] |= GONE; n++; } }
  console.log(`${a}: ${n} taken out, ${stay} story rooms stay`);
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
