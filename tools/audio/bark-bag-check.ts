/**
 * Bark shuffle bags (src/audio/dialogue/shuffleBag.ts), measured against a uniform pick:
 *  - no line twice in a row, ever (reshuffles included), over 20,000 draws;
 *  - each cycle of n draws deals every line once;
 *  - a busy context (12 lines, one bark every 50 s): how often a line comes back within 10 minutes, and the shortest gap
 *    before a line returns (a bag can't reach 0% when the window holds as many barks as lines; only fixed rotation can).
 *   npx tsx tools/audio/bark-bag-check.ts
 */
import { ShuffleBags } from '../../src/audio/dialogue/shuffleBag';
import { Rng } from '../../src/audio/worklets/dsp';
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const rng = new Rng(4242), bags = new ShuffleBags();
for (const n of [2, 3, 12, 64]) {
  const seq: number[] = []; for (let k = 0; k < 20000; k++) seq.push(bags.draw(`t${n}`, n, `sig${n}`, rng));
  const back = seq.filter((v, i) => i > 0 && v === seq[i - 1]).length; let cyc = 0; for (let c = 0; c + n <= seq.length; c += n) if (new Set(seq.slice(c, c + n)).size !== n) cyc++;
  console.log(`  ${String(n).padStart(2)} lines: back-to-back repeats ${back}, cycles missing a line ${cyc}`); if (back || cyc) fail(`${n} lines`);
}
// A busy context: 12 lines, a bark every 50 s; a repeat = a line heard again within 600 s (12 draws).
const window = (pick: () => number) => { const seq: number[] = []; for (let k = 0; k < 20000; k++) seq.push(pick()); let rep = 0; for (let i = 0; i < seq.length; i++) if (seq.slice(Math.max(0, i - 11), i).includes(seq[i])) rep++; return rep / seq.length; };
const bag = window(() => bags.draw('busy', 12, 'busy', rng)), uni = window(() => (rng.next() * 12) | 0);
const minGap = (() => { const seq: number[] = []; for (let k = 0; k < 20000; k++) seq.push(bags.draw('gap', 12, 'gap', rng)); let m = 99; const last = new Map<number, number>(); seq.forEach((v, i) => { if (last.has(v)) m = Math.min(m, i - last.get(v)!); last.set(v, i); }); return m; })();
console.log(`  busy context (12 lines, a bark every 50 s, the harshest case: the window holds as many barks as lines): heard again within 10 minutes: uniform ${(uni * 100).toFixed(0)}% of barks, bag ${(bag * 100).toFixed(0)}%; shortest gap before a line returns ${minGap} barks (uniform: 1)`);
if (bag >= uni || minGap < 6) fail('bag should repeat less than a uniform pick and space every line >= n/2 barks apart');
// The same rate with a 24-line context (the bark pass doubled many pools).
{ const w24 = (pick: () => number) => { const seq: number[] = []; for (let k = 0; k < 20000; k++) seq.push(pick()); let rep = 0; for (let i = 0; i < seq.length; i++) if (seq.slice(Math.max(0, i - 11), i).includes(seq[i])) rep++; return rep / seq.length; };
  console.log(`  24-line context, same rate: uniform ${(w24(() => (rng.next() * 24) | 0) * 100).toFixed(0)}%, bag ${(w24(() => bags.draw('b24', 24, 'b24', rng)) * 100).toFixed(0)}%`); }
console.log(fails ? `bark bag check FAILED (${fails})` : 'bark bag check passed'); if (fails) process.exit(1);
