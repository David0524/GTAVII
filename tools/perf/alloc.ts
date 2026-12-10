/**
 * Who allocates? Reads alloc.json (tools/perf/run.ts --heap: CDP sampling heap profiler from the first play phase to the
 * end, including objects the GC already collected) and sums sampled bytes by allocating function (self) and by the
 * nearest src/ frame (owner), source-mapped through the unminified build.
 *   npx tsx tools/perf/alloc.ts perf-out/<run> [dist-perf]
 */
import fs from 'node:fs';
import path from 'node:path';
import { SourceMapConsumer } from 'source-map-js';
const [, , run, dist = 'dist-perf'] = process.argv;
type N = { callFrame: { functionName: string; url: string; lineNumber: number; columnNumber: number }; selfSize: number; id: number; children: N[] };
const prof = JSON.parse(fs.readFileSync(path.join(run, 'alloc.json'), 'utf8')) as { head: N };
const maps: Record<string, SourceMapConsumer | null> = {};
const loc = (cf: N['callFrame']) => {
  if (!cf.url) return { s: `${cf.functionName || '(native)'}`, ours: false };
  const b = cf.url.split('/').pop()!; const f = path.join(dist, 'assets', b + '.map');
  if (!(b in maps)) maps[b] = fs.existsSync(f) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) : null;
  const o = maps[b]?.originalPositionFor({ line: cf.lineNumber + 1, column: Math.max(0, cf.columnNumber) });
  const src = (o?.source ?? b).replace(/^.*?(?=(src|node_modules)\/)/, '');
  return { s: `${cf.functionName || '(anon)'} @ ${src}:${o?.line ?? '?'}`, ours: /^src\//.test(src) };
};
const self = new Map<string, number>(), owner = new Map<string, number>(); let total = 0;
const walk = (n: N, ourFrame: string | null) => {
  const l = loc(n.callFrame); const mine = l.ours ? l.s : ourFrame;
  if (n.selfSize) { total += n.selfSize; self.set(l.s, (self.get(l.s) ?? 0) + n.selfSize); const k = mine ?? `(no src/ frame) ${l.s}`; owner.set(k, (owner.get(k) ?? 0) + n.selfSize); }
  for (const c of n.children) walk(c, mine);
};
walk(prof.head, null);
const MB = (b: number) => (b / 1048576).toFixed(1);
// per stream: the src/ directory of the nearest src/ frame
const STREAM: [RegExp, string][] = [[/src\/(world|engine|render|physics|camera|input|player|settings|save|shared|mission)\/|src\/main\.ts/, 'engine'], [/src\/characters\//, 'characters'], [/src\/vehicles\//, 'vehicles'], [/src\/audio\//, 'audio'], [/src\/sim\//, 'sim'], [/src\/interiors\//, 'interiors'], [/src\/gameplay\//, 'gameplay'], [/src\/(ui|cinematics)\//, 'ui']];
const streams = new Map<string, number>();
for (const [k, v] of owner) { const st = STREAM.find(([r]) => r.test(k))?.[1] ?? '(no src/ frame)'; streams.set(st, (streams.get(st) ?? 0) + v); }
const L = [`# Allocations (sampled, incl. collected): ${path.basename(run)}`, '', `Total sampled ${MB(total)} MB from the first play phase to the end of the route.`, '', '## By stream (nearest src/ frame; src/mission counted as engine)', '', ...[...streams].sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${MB(v)} MB`), '', '## By nearest src/ frame', '',
  ...[...owner].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `- ${MB(v)} MB  ${k}`), '', '## By allocating function', '',
  ...[...self].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `- ${MB(v)} MB  ${k}`)];
fs.writeFileSync(path.join(run, 'alloc.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
