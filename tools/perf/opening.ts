/**
 * The opening, from a run: load marks, shader links before/after the card lifts (ui:cutscene), the worst frame the
 * player sees in the opening, ui:play against castReady:lead-drawn, and the heap live after GC at the end of the route.
 *   npx tsx tools/perf/opening.ts perf-out/<run> [perf-out/<run2> ...]
 */
import fs from 'node:fs';
import path from 'node:path';
for (const run of process.argv.slice(2)) {
  const P = JSON.parse(fs.readFileSync(path.join(run, 'probe.json'), 'utf8'));
  const marks: [string, number][] = P.load ?? [];
  const mark = (n: string) => marks.find((m) => m[0] === n)?.[1];
  const i = P.phases.indexOf('intro');
  const reachedPlay = !P.meta.notes?.error && mark('ui:play') !== undefined;
  const tCut = mark('ui:cutscene'), tPlay = mark('ui:play'), tLead = mark('castReady:lead-drawn'), tReady = mark('castReady:ready');
  const links = (P.links as [number, number, number, string][]).filter((l) => l[2] === i);
  const before = tCut === undefined ? NaN : links.filter((l) => l[0] < tCut).reduce((s, l) => s + l[1], 0);
  const after = tCut === undefined ? NaN : links.filter((l) => l[0] >= tCut).reduce((s, l) => s + l[1], 0);
  const vis = tCut === undefined ? [] : (P.frames as number[][]).filter((f) => f[3] === i && f[0] > tCut + 50);
  const cpu = vis.map((f) => f[2]).filter((c) => c >= 0).sort((a, b) => a - b), iv = vis.map((f) => f[1]).sort((a, b) => a - b);
  const med = cpu[Math.floor(cpu.length / 2)] ?? 0;
  const f1 = (x: number | undefined) => (x === undefined || Number.isNaN(x) ? '–' : (x / 1000).toFixed(1) + ' s');
  console.log(`## ${P.meta.sha} · ${P.quality}`);
  console.log(`- reached play: ${reachedPlay ? 'yes' : `NO (${P.meta.notes?.error ?? 'no ui:play mark'})`}`);
  console.log(`- marks (s from page start): castReady:lead-drawn ${f1(tLead)} · castReady:ready ${f1(tReady)} · ui:cutscene ${f1(tCut)} · ui:play ${f1(tPlay)}${tPlay !== undefined && tLead !== undefined ? ` · ui:play − lead-drawn ${((tPlay - tLead) / 1000).toFixed(1)} s` : ''}`);
  console.log(`- warm marks: ${marks.filter((m) => /warm/.test(m[0])).map((m) => `${m[0]} @ ${f1(m[1])}`).join(' · ') || '–'}`);
  console.log(`- intro shader links: behind the card ${before.toFixed(0)} ms · after ui:cutscene ${after.toFixed(0)} ms`);
  console.log(`- opening (after ui:cutscene): ${vis.length} frames · loop CPU p50 ${med.toFixed(1)} · worst ${(cpu[cpu.length - 1] ?? 0).toFixed(0)} ms (${(((cpu[cpu.length - 1] ?? 0) / Math.max(1, med))).toFixed(1)}× median) · frames > 2 s: ${cpu.filter((c) => c > 2000).length} · worst rAF interval ${(iv[iv.length - 1] ?? 0).toFixed(0)} ms`);
  console.log(`- heap live after GC at end of route: ${P.meta.notes?.heapAfterGcMB ?? '–'} MB`);
  console.log('');
}
