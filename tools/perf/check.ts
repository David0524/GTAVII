/**
 * CI-style perf gate (`npm run perf`): run the fixed route, analyse it, compare with docs/perf/budgets.json.
 *   npm run perf                       build (unminified + maps), Low tier route, gate
 *   npm run perf -- --quality=high     another tier
 *   npx tsx tools/perf/check.ts --summary=perf-out/<run>/summary.json   gate an existing run only
 * Fails (exit 1) when, in any gated phase:
 *   - long tasks (> 50 ms) exceed the phase's allowance (baseline count; lower it as owners land fixes; never raise it
 *     without a note in docs/perf/BUDGETS.md), or
 *   - the worst frame's loop CPU exceeds `worstX` x the phase's median loop CPU (SwiftShader: relative), or, on real
 *     hardware (--hw), the tier's absolute worst-frame and CPU p95 budgets in ms, or
 *   - hitches (frames > 3x median) exceed the allowance, or
 *   - the JS heap (max over the play phases) exceeds the tier's `heapMB.max`.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const quality = arg('quality', 'low'), hw = process.argv.includes('--hw');
let summaryPath = arg('summary', '');
if (!summaryPath) {
  const out = `perf-out/check-${quality}`;
  execSync('npm run perf:build', { cwd: ROOT, stdio: 'inherit' });
  execSync(`npx tsx tools/perf/run.ts --quality=${quality} --dist=dist-perf --out=${out}`, { cwd: ROOT, stdio: 'inherit' });
  execSync(`npx tsx tools/perf/analyze.ts ${out} --dist=dist-perf`, { cwd: ROOT, stdio: 'inherit' });
  summaryPath = path.join(out, 'summary.json');
}
const S = JSON.parse(fs.readFileSync(path.resolve(ROOT, summaryPath), 'utf8'));
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/perf/budgets.json'), 'utf8'));
const tier = B.tiers[S.quality] ?? B.tiers.low;
const fails: string[] = [], rows: string[] = [];
for (const [name, g] of Object.entries<any>(tier.phases)) {
  const p = S.phases[name];
  if (!p) { fails.push(`${name}: phase missing from the run`); continue; }
  // loop CPU, not the rAF interval: in SwiftShader the interval is software raster; CPU spikes transfer to hardware
  const worstX = p.cpu.worst / Math.max(1, p.cpu.p50);
  const checks: [string, boolean, string][] = [
    ['long tasks', p.longTasks.count <= g.longTasks, `${p.longTasks.count} (allow ${g.longTasks})`],
    ['hitches', p.hitches.count <= g.hitches, `${p.hitches.count} (allow ${g.hitches})`],
    ['worst/median', worstX <= g.worstX, `${worstX.toFixed(1)}x (allow ${g.worstX}x)`],
  ];
  if (hw) checks.push(['worst ms', p.interval.worst <= tier.hw.worstFrameMs, `${p.interval.worst} ms (allow ${tier.hw.worstFrameMs})`], ['CPU p95 ms', p.cpu.p95 <= tier.hw.cpuP95Ms, `${p.cpu.p95} ms (allow ${tier.hw.cpuP95Ms})`]);
  for (const [k, ok, v] of checks) { rows.push(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(9)} ${k.padEnd(13)} ${v}`); if (!ok) fails.push(`${name} ${k}: ${v}`); }
}
// JS heap ceiling over the play phases (ratchet `max`, end state `target`)
if (tier.heapMB) {
  const peak = Math.max(0, ...Object.entries<any>(S.phases).filter(([n]) => n !== 'boot').map(([, p]) => p.heapMB?.max ?? 0));
  const ok = peak <= tier.heapMB.max;
  rows.push(`${ok ? 'ok  ' : 'FAIL'} ${'play'.padEnd(9)} ${'heap MB max'.padEnd(13)} ${peak} (allow ${tier.heapMB.max}, target ${tier.heapMB.target})`);
  if (!ok) fails.push(`heap: ${peak} MB (allow ${tier.heapMB.max})`);
  // live after a forced GC at the end of the route (deterministic; runs recorded before this metric have none)
  if (tier.heapMB.afterGc && S.heapAfterGcMB != null) {
    const ok2 = S.heapAfterGcMB <= tier.heapMB.afterGc;
    rows.push(`${ok2 ? 'ok  ' : 'FAIL'} ${'end'.padEnd(9)} ${'heap after GC'.padEnd(13)} ${S.heapAfterGcMB} (allow ${tier.heapMB.afterGc}, target ${tier.heapMB.afterGcTarget})`);
    if (!ok2) fails.push(`heap after GC: ${S.heapAfterGcMB} MB (allow ${tier.heapMB.afterGc})`);
  }
}
console.log(`perf gate · ${S.meta.sha} · ${S.quality} · ${S.backend}\n` + rows.join('\n'));
if (fails.length) { console.error(`\nperf gate FAILED (${fails.length}):\n- ` + fails.join('\n- ')); process.exit(1); }
console.log('\nperf gate passed');
