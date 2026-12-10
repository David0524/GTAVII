/**
 * Who calls a hot function? Callers (6 frames up, source-mapped) of every CPU sample whose leaf is <fn>, over a run's
 * per-phase profiles.   npx tsx tools/perf/callers.ts perf-out/<run> <functionName> [dist-perf]
 */
import fs from 'node:fs'; import zlib from 'node:zlib';
import { SourceMapConsumer } from 'source-map-js';
const [,, run, fnName, dist = 'dist-perf'] = process.argv;
const profs = JSON.parse(zlib.gunzipSync(fs.readFileSync(run + '/profiles.json.gz')).toString());
const maps: Record<string, any> = {}; const loc = (cf: any) => { if (!cf.url) return cf.functionName; const b = cf.url.split('/').pop(); const f = dist + '/assets/' + b + '.map'; if (!(b in maps)) maps[b] = fs.existsSync(f) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) : null; const o = maps[b]?.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber }); return `${cf.functionName} @ ${(o?.source ?? b).replace(/^.*?(?=(src|node_modules)\/)/, '')}:${o?.line}`; };
const agg = new Map<string, number>();
for (const p of Object.values<any>(profs)) {
  const byId = new Map<number, any>(p.nodes.map((n: any) => [n.id, n])); const parent = new Map<number, number>(); for (const n of p.nodes) for (const c of (n.children ?? []) as number[]) parent.set(c, n.id);
  const cnt = new Map<number, number>(); for (const s of p.samples as number[]) cnt.set(s, (cnt.get(s) ?? 0) + 1);
  for (const [id, c] of cnt) { const n = byId.get(id); if (n.callFrame.functionName !== fnName) continue;
    const chain: string[] = []; let x: number | undefined = parent.get(id); while (x !== undefined && chain.length < 12) { const cf = byId.get(x).callFrame; chain.push(loc(cf)); x = parent.get(x); }
    const k = chain.join(' <- '); agg.set(k, (agg.get(k) ?? 0) + c); }
}
for (const [k, v] of [...agg].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(v, k, '\n');
