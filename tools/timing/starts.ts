/**
 * Several fresh starts of the same pair, read together. One start a side is not enough for the main thread: the same build differs from start to start
 * (PERF, 12-31: 1 to 8 ms on High), and the range pair.ts prints knows only what varies WITHIN a start.
 *   npx tsx tools/timing/starts.ts [--spots=W23,TimesSq] a.1.json a.2.json a.3.json      files of pair.ts --spots, the same sides and spots in each
 * Every start gives one ratio (the middle of its places and times of day). Printed: each start's, their middle, and lowest to highest.
 * That spread, not a 95% range, is the honest width with three or four starts. If it holds both signs, there is no result.
 */
import fs from 'node:fs'; import path from 'node:path';
const arg = process.argv.slice(2), files = arg.filter((a) => !a.startsWith('--')), names = arg.find((a) => a.startsWith('--spots='))?.slice(8).split(',') ?? [];
type F = { k: number; night: boolean; ms: number; cpu: number; cars: number; people: number; draws: number }; type Q = { side: string; x: number; z: number; night: boolean; after: Record<string, number> | null; before: Record<string, number> | null };
type D = { sides: string[]; raw: { real: F[]; main: F[] }[]; states: Q[]; errors: string[][]; voids?: unknown[] };
const med = (q: number[]) => { const a = [...q].sort((x, y) => x - y), h = a.length >> 1; return !a.length ? NaN : a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2; }, pc = (x: number) => `${x >= 1 ? '+' : ''}${((x - 1) * 100).toFixed(1)}%`;
const D = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')) as D), spots = [...new Set(D[0].states.map((q) => `${q.x},${q.z}`))], seg = +(arg.find((a) => a.startsWith('--seg='))?.slice(6) ?? 4);
if (D.some((d) => d.sides.join() !== D[0].sides.join())) throw new Error('not the same sides in every file');
/** a start's readings of one side, by place and time of day. A first frame of a block (files up to 12-31, 08:57 UTC) is left out: under a third of its block's middle */
const cells = (d: D, i: number) => { const m = new Map<string, { frame: number[]; main: number[]; cars: number[]; people: number[]; draws: number[] }>(), at = (n: boolean, sp: number) => { const k = `${sp}|${n ? 'night' : 'day'}`; return m.get(k) ?? m.set(k, { frame: [], main: [], cars: [], people: [], draws: [] }).get(k)!; };
  const r = d.raw[i].real; for (let b = 0; b < r.length; b += seg) { const l = r.slice(b, b + seg), t = med(l.map((f) => f.ms)) / 3; for (const f of l) { const c = at(f.night, Math.floor((f.k % (spots.length * seg)) / seg)); if (f.ms >= t) c.frame.push(f.ms); c.cars.push(f.cars); c.people.push(f.people); c.draws.push(f.draws); } }
  for (const f of d.raw[i].main) at(f.night, Math.floor((Math.floor(f.k / 100) % (spots.length * seg)) / seg)).main.push(f.cpu); return m; };
const line = (what: string, l: number[]) => `  ${what.padEnd(22)} ${pc(med(l)).padStart(7)}   starts ${l.map(pc).join(' ')}${l.length > 1 ? `   ${pc(Math.min(...l))} to ${pc(Math.max(...l))}${Math.min(...l) < 1 && Math.max(...l) > 1 ? '  both signs: no result' : ''}` : '   ONE START: says nothing about the main thread'}`;
for (let i = 1; i < D[0].sides.length; i++) { console.log(`A ${path.basename(D[0].sides[0])}\nB ${path.basename(D[0].sides[i])}`); const C = D.map((d) => [cells(d, 0), cells(d, i)] as const), keys = [...C[0][0].keys()];
  for (const w of ['frame', 'main'] as const) { const per = (k: string) => C.map(([a, b]) => med(b.get(k)![w]) / med(a.get(k)![w])); console.log(line(`${w}, all`, C.map(([a, b]) => med(keys.map((k) => med(b.get(k)![w]) / med(a.get(k)![w])))))); for (const k of keys) { const [sp, t] = k.split('|'); console.log(line(`${w}, ${names[+sp] ?? spots[+sp]} ${t}`, per(k))); } 
    for (const [j, n] of [[0, 'A'], [1, 'B']] as const) console.log(`  ${w} ms ${n}: ${keys.map((k) => `${names[+k.split('|')[0]] ?? spots[+k.split('|')[0]]} ${k.split('|')[1]} ${C.map((c) => med(c[j].get(k)![w]).toFixed(w === 'main' ? 1 : 0)).join('/')}`).join(', ')}`); }
  for (const w of ['cars', 'people', 'draws'] as const) console.log(`  ${w}: ${keys.map((k) => `${names[+k.split('|')[0]] ?? spots[+k.split('|')[0]]} ${k.split('|')[1]} ${C.map(([a, b]) => `${med(a.get(k)![w])}>${med(b.get(k)![w])}`).join(' ')}`).join(', ')}`);
  D.forEach((d, n) => { const live = (s: number) => [...new Set(d.states.filter((q) => q.side === d.sides[s]).map((q) => q.after?.live ?? -1))].sort((x, y) => x - y).join(','), open = d.states.filter((q) => q.before?.open || q.after?.open).length; console.log(`  start ${n + 1}: rooms ${live(0)} / ${live(i)}${live(0) !== live(i) ? '  <-- NOT THE SAME' : ''}, blocks not complete ${open} of ${d.states.length}, void blocks ${d.voids?.length ?? 'not checked'}, page errors ${d.errors.map((e) => e.length).join('/')}`); }); }
