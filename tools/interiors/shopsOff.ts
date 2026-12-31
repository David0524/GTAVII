/**
 * Take the generated shops and lobbies out of buildings whose new front has its own glass and mapped rooms (story rooms stay).
 * Edits public/data/interiors/index.json in place, on any branch; run it in the merge that brings the front in, not before.
 *   npx tsx tools/interiors/shopsOff.ts 3975 1227 …      whole buildings; b109u1 takes one shop out, "1069:West 33rd Street" the shops on one street
 */
import fs from 'node:fs';
import path from 'node:path';
import { GONE, type WireIndex } from '../../src/interiors/indexFormat';
const FILE = path.resolve(import.meta.dirname, '../../public/data/interiors/index.json'), raw = fs.readFileSync(FILE, 'utf8'), I = JSON.parse(raw) as WireIndex;
for (const arg of process.argv.slice(2)) {
  const one = /^b(\d+)u(\d+)$/.exec(arg), a = one ? one[1] : arg.split(':')[0], street = arg.includes(':') ? I.streets.indexOf(arg.split(':')[1]) : -1; if (arg.includes(':') && street < 0) { console.log(`${arg}: no such street`); process.exitCode = 1; continue; }
  const b = I.b.find((q) => (q as unknown[])[0] === +a) as unknown[] | undefined; if (!b) { console.log(`${a}: no such building`); process.exitCode = 1; continue; }
  let n = 0, stay = 0; (b[14] as number[][]).forEach((u, k) => { if ((one && k !== +one[2]) || (street >= 0 && u[10] !== street)) return; if (I.kinds[u[0]] === 'hero') stay++; else if (!(u[11] & GONE)) { u[11] |= GONE; n++; } });
  console.log(`${arg}: ${n} taken out, ${stay} story rooms stay`);
}
fs.writeFileSync(FILE, JSON.stringify(I) + (raw.endsWith('\n') ? '\n' : ''));
