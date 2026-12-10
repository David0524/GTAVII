/**
 * What share of main-thread JS time (non-idle CPU samples) falls under a function, per phase (inclusive: any sample
 * with that function on its stack).   npx tsx tools/perf/share.ts perf-out/<run> <functionName> [<functionName>...]
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
const [, , run, ...fns] = process.argv;
const profs = JSON.parse(zlib.gunzipSync(fs.readFileSync(run + '/profiles.json.gz')).toString()) as Record<string, any>;
const IDLE = new Set(['(idle)', '(program)', '(root)']);
for (const [ph, p] of Object.entries(profs)) {
  const byId = new Map<number, any>(p.nodes.map((n: any) => [n.id, n])); const parent = new Map<number, number>();
  for (const n of p.nodes) for (const c of (n.children ?? []) as number[]) parent.set(c, n.id);
  let busy = 0; const hit = new Map<string, number>();
  for (const s of p.samples as number[]) {
    const n = byId.get(s); if (IDLE.has(n.callFrame.functionName)) continue; busy++;
    const seen = new Set<string>();
    for (let x: number | undefined = s; x !== undefined; x = parent.get(x)) { const f = byId.get(x).callFrame.functionName; if (fns.includes(f)) seen.add(f); }
    for (const f of seen) hit.set(f, (hit.get(f) ?? 0) + 1);
  }
  console.log(ph.padEnd(10), `busy ${busy} samples`, fns.map((f) => `${f} ${((100 * (hit.get(f) ?? 0)) / Math.max(1, busy)).toFixed(1)}%`).join('  '));
}
