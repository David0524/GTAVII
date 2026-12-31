/**
 * One page at a time, for walks on High: two High pages need 13 GB, more than the timing machine has to spare.
 * Runs pair.ts with one side per start, in the order given (default A B B A, so a machine that slowly speeds up or slows down hits both sides alike),
 * then compares the same stretch, the same time of day and the same frame across the starts.
 *   npx tsx tools/timing/alone.ts --sides='distA?query;distB?query#spin=3' --out=res/x.json [--order=ABBA] --tier=high --pace=1.5 --walksec=20 --stretches=3 …
 * Everything but --sides, --order and --out goes to pair.ts as it is. --exec=<file> another copy of pair.ts. A start already saved is not run again.
 * Read `noise` first: it is one start against another start of the SAME side. A difference no larger than that says nothing.
 */
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const arg = process.argv.slice(2), get = (k: string) => arg.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), out = get('out')!, sides = get('sides')!.split(';'), order = [...(get('order') ?? 'AB'.concat('BA'))], exec = get('exec') ?? path.join(import.meta.dirname, 'pair.ts');
const rest = arg.filter((a) => !/^--(sides|order|out|exec)=/.test(a)), at = (l: string) => l.charCodeAt(0) - 65;
type Frame = { k: number; night: boolean; ms: number; cars: number; people: number; draws: number }; type Walk = { night: boolean; seg: number; f: number[] };
type Run = { finished: boolean; strolls: Walk[][]; raw: { real: Frame[] }[]; frontsOpen: { blocks: number; notComplete: number }[]; states: { after: { live: number } | null }[]; errors: string[][]; freeGB: number; totalS: number };
const runs = order.map((l, i) => { const f = `${out}.${i}${l}.json`; if (!fs.existsSync(f)) { const r = spawnSync('npx', ['tsx', exec, `--sides=${sides[at(l)]}`, `--out=${f}`, ...rest], { stdio: ['ignore', 'inherit', 'inherit'] }); if (!fs.existsSync(f)) throw new Error(`start ${i}${l} left no readings (exit ${r.status}); run again to go on from here`); } return { l, d: JSON.parse(fs.readFileSync(f, 'utf8')) as Run }; });
const med = (q: number[]) => { const a = [...q].sort((x, y) => x - y), h = a.length >> 1; return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; }, pct = (q: number[], p: number) => { const a = [...q].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const ci = (r: number[]) => { const b = Array.from({ length: 1000 }, () => med(r.map(() => r[Math.floor(rnd() * r.length)]))).sort((x, y) => x - y), p = (x: number) => `${x >= 1 ? '+' : ''}${((x - 1) * 100).toFixed(1)}`; return `${p(med(r))}% (${p(b[25])} to ${p(b[975])})`; };
/** what one start gave, by stretch and by frame; the n-th visit of a stretch is its own key */
const read = (d: Run) => { const main = new Map<string, number>(), p99 = new Map<string, number>(), frame = new Map<string, number>(), n = new Map<string, number>(), key = (k: string) => { const c = n.get(k) ?? 0; n.set(k, c + 1); return `${k}/${c}`; };
  for (const w of d.strolls[0]) { const k = key(`w${w.night}${w.seg}`); main.set(k, med(w.f)); p99.set(k, pct(w.f, 0.99)); } for (const f of d.raw[0].real) frame.set(key(`f${f.night}${f.k}`), f.ms); return { main, p99, frame }; };
const R = runs.map((r) => ({ l: r.l, ...read(r.d) })), kinds = ['frame', 'main', 'p99'] as const;
/** per key: the median over B's starts by the median over A's */
const cmp = (A: typeof R, B: typeof R, w: (typeof kinds)[number]) => { const ks = [...A[0][w].keys()].filter((k) => [...A, ...B].every((r) => r[w].has(k))); return ks.length ? `${ci(ks.map((k) => med(B.map((r) => r[w].get(k)!)) / med(A.map((r) => r[w].get(k)!))))} n ${ks.length}` : 'nothing'; };
const lines: string[] = [];
runs.forEach(({ l, d }, i) => { const F = d.raw[0].real, W = d.strolls[0].flatMap((w) => w.f), rooms = [...new Set(d.states.map((q) => q.after?.live ?? -1))].sort((a, b) => a - b), o = d.frontsOpen[0];
  lines.push(`start ${i}${l}: frame typical ${med(F.map((f) => f.ms)).toFixed(0)}, longest ${Math.max(...F.map((f) => f.ms)).toFixed(0)} (${F.length}) | main typical ${med(W).toFixed(1)}, p99 ${pct(W, 0.99).toFixed(1)}, longest ${Math.max(...W).toFixed(0)}, over 50 ms ${(100 * W.filter((x) => x > 50).length / W.length).toFixed(1)}% (${W.length}) | cars ${med(F.map((f) => f.cars))}, people ${med(F.map((f) => f.people))}, draws ${med(F.map((f) => f.draws))} | rooms ${rooms.join(',')}${rooms.includes(-1) ? ' VOID' : ''}, not complete ${o.notComplete}/${o.blocks}, page errors ${d.errors[0].length}, finished ${d.finished}, ${d.freeGB} GB free, ${d.totalS} s`); });
for (const l of [...new Set(order)].sort()) { const same = R.filter((r) => r.l === l); for (let i = 1; i < same.length; i++) for (const w of kinds) lines.push(`noise ${l}: start ${i + 1} against ${i}, ${w} ${cmp([same[0]], [same[i]], w)}`); if (l !== 'A') for (const w of kinds) lines.push(`${l} against A, ${w} ${cmp(R.filter((r) => r.l === 'A'), same, w)}`); }
console.log(sides.map((s, i) => `${String.fromCharCode(65 + i)} = ${path.basename(s)}`).join('\n') + '\n' + lines.join('\n')); fs.writeFileSync(out, JSON.stringify({ sides, order, lines }));
