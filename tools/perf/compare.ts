/**
 * Before/after table of two analysed runs (summary.json), per phase.
 *   npx tsx tools/perf/compare.ts perf-out/<before> perf-out/<after> [--md=out.md]
 */
import fs from 'node:fs';
import path from 'node:path';
const [, , a, b] = process.argv;
const out = process.argv.find((x) => x.startsWith('--md='))?.slice(5);
const A = JSON.parse(fs.readFileSync(path.join(a, 'summary.json'), 'utf8')), B = JSON.parse(fs.readFileSync(path.join(b, 'summary.json'), 'utf8'));
const f = (x: number | undefined) => (x === undefined || Number.isNaN(x) ? '–' : String(+x.toFixed(1)));
const arrow = (x: number, y: number, lowerBetter = true) => (x === y ? '' : (y < x) === lowerBetter ? ' ✓' : ' ✗');
const cell = (x: number, y: number) => `${f(x)} → ${f(y)}${arrow(x, y)}`;
const L = [`### ${A.meta.sha} → ${B.meta.sha} · ${B.quality} · ${B.backend}`, '',
  '| phase | worst loop CPU ms | worst× (worst/p50) | p95 loop CPU ms | hitches | long tasks | shader links n | shader link ms | GC worst ms | heap max MB | draw calls p50 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const ph of Object.keys(A.phases)) {
  const p = A.phases[ph], q = B.phases[ph]; if (!q) continue;
  const wx = (s: any) => s.cpu.worst / Math.max(1, s.cpu.p50);
  L.push(`| ${ph} | ${cell(p.cpu.worst, q.cpu.worst)} | ${cell(wx(p), wx(q))} | ${cell(p.cpu.p95, q.cpu.p95)} | ${cell(p.hitches.count, q.hitches.count)} | ${cell(p.longTasks.count, q.longTasks.count)} | ${cell(p.shaderLinks?.count ?? NaN, q.shaderLinks?.count ?? NaN)} | ${cell(p.shaderLinks?.totalMs ?? NaN, q.shaderLinks?.totalMs ?? NaN)} | ${cell(p.gc.worst, q.gc.worst)} | ${cell(p.heapMB?.max ?? NaN, q.heapMB?.max ?? NaN)} | ${cell(p.draws?.callsP50 ?? NaN, q.draws?.callsP50 ?? NaN)} |`);
}
console.log(L.join('\n'));
if (out) fs.writeFileSync(out, L.join('\n') + '\n');
