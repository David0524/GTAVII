/**
 * New Game P0 check (oversight's criteria): the intro split into card (intro start -> first cutscene frame) / cutscene
 * (-> play) / play (dialogue + walk). Per segment: frames, median and worst rAF interval, worst frame with its link ms
 * (links = getProgramParameter > 2 ms inside that interval), frames holding more than one link, and the longest single
 * links by material. With the CPU profile: functions inclusive in frames > 3x the segment median (node building etc.).
 *   npx tsx tools/perf/p0split.ts perf-out/<run> [dist-perf]
 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { SourceMapConsumer } from 'source-map-js';
const [,, run, dist = 'dist-perf'] = process.argv;
const d = JSON.parse(fs.readFileSync(run + '/probe.json', 'utf8')); const ph: string[] = d.phases; const n = d.meta.notes;
const at = (name: string) => d.phaseAt.find((x: number[]) => ph[x[0]] === name)?.[1];
const tI = at('intro'), tP = at('dialogue') ?? Infinity, tC = n.cutsceneAt ? +n.cutsceneAt : null;
const seg = (t: number) => t < tI ? null : tC != null && t < tC ? 'card' : t < tP ? 'cutscene' : 'play';
const links = d.links.filter((l: number[]) => seg(l[0]));
type F = { t: number; iv: number; links: number[][] };
const segs: Record<string, F[]> = {};
for (const f of d.frames) { const s = seg(f[0]); if (!s || !['intro', 'dialogue', 'walk'].includes(ph[f[3]])) continue; (segs[s] ??= []).push({ t: f[0], iv: f[1], links: [] }); }
// a link belongs to the frame whose rAF interval contains its start
for (const l of links) { const s = seg(l[0])!; const fr = segs[s]?.find((f) => l[0] <= f.t && l[0] >= f.t - f.iv); if (fr) fr.links.push(l); }
const out: string[] = [`# ${run.split('/').pop()} · ${d.meta.sha} · ${d.meta.quality} · ${n.intro ?? ''}`, '',
  '| segment | s | frames | median ms | worst ms | links in worst frame (n / ms) | frames with > 1 link | max links in a frame | link ms total |', '|---|---|---|---|---|---|---|---|---|'];
for (const s of ['card', 'cutscene', 'play']) {
  const F = segs[s]; if (!F?.length) continue;
  const iv = F.map((f) => f.iv).sort((a, b) => a - b), med = iv[iv.length >> 1], w = F.reduce((a, b) => (b.iv > a.iv ? b : a));
  const span = (F[F.length - 1].t - F[0].t + F[0].iv) / 1000;
  out.push(`| ${s} | ${span.toFixed(0)} | ${F.length} | ${med.toFixed(0)} | ${w.iv.toFixed(0)} | ${w.links.length} / ${w.links.reduce((a, l) => a + l[1], 0).toFixed(0)} | ${F.filter((f) => f.links.length > 1).length} | ${Math.max(...F.map((f) => f.links.length))} | ${F.reduce((a, f) => a + f.links.reduce((b, l) => b + l[1], 0), 0).toFixed(0)} |`);
}
// links issued (linkProgram calls) per frame, from the probe (newer probes only)
if (d.issued?.length) for (const s of ['card', 'cutscene', 'play']) {
  const I = d.issued.filter((x: number[]) => seg(x[0]) === s); if (!I.length) continue;
  out.push(`- ${s}: links issued in ${I.length} frames, max ${Math.max(...I.map((x: number[]) => x[1]))} in one frame, ${I.filter((x: number[]) => x[1] > 1).length} frames with > 1`);
}
out.push('', 'Longest single links:');
for (const l of [...links].sort((a: number[], b: number[]) => b[1] - a[1]).slice(0, 10)) out.push(`- ${l[1].toFixed(0)} ms (${seg(l[0])}) ${l[3]}`);
// profile: what runs in the bad frames (inclusive src/ and three node-builder functions)
try {
  const profs = JSON.parse(zlib.gunzipSync(fs.readFileSync(run + '/profiles.json.gz')).toString());
  const maps: Record<string, any> = {};
  const loc = (cf: any) => { if (!cf.url) return cf.functionName || '(anon)'; const b = cf.url.split('/').pop(); const f = dist + '/assets/' + b + '.map'; if (!(b in maps)) maps[b] = fs.existsSync(f) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) : null; const o = maps[b]?.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber }); return `${cf.functionName || '(anon)'} @ ${(o?.source ?? b).replace(/^.*?(?=(src|node_modules)\/)/, '').replace('node_modules/three/build/', 'three/')}:${o?.line}`; };
  for (const pn of ['intro']) {
    const p = profs[pn]; if (!p) continue;
    const byId = new Map<number, any>(p.nodes.map((x: any) => [x.id, x])); const parent = new Map<number, number>(); for (const x of p.nodes) for (const c of (x.children ?? [])) parent.set(c, x.id);
    const off = p.startTime / 1000 - tI;
    for (const s of ['card', 'cutscene']) {
      const F = segs[s]; if (!F?.length) continue;
      const iv = F.map((f) => f.iv).sort((a, b) => a - b), med = iv[iv.length >> 1];
      const bad = F.filter((f) => f.iv > 3 * med).map((f) => [f.t - f.iv + off, f.t + off]);
      const inc = new Map<string, number>(); let tot = 0, t = p.startTime / 1000;
      for (let i = 0; i < p.samples.length; i++) {
        t += p.timeDeltas[i] / 1000; if (!bad.some(([a, b]) => t >= a && t <= b)) continue;
        const dt = p.timeDeltas[i] / 1000; tot += dt; const seen = new Set<string>(); let x: number | undefined = p.samples[i];
        while (x !== undefined) { const cf = byId.get(x).callFrame; const k = loc(cf); if (/src\/|getNodeBuilderState|NodeBuilder|\bbuild\b|getProgramParameter|_completeCompile|createRenderPipeline|\(garbage/.test(k)) seen.add(k); x = parent.get(x); }
        for (const k of seen) inc.set(k, (inc.get(k) ?? 0) + dt);
      }
      out.push('', `Profile, ${s}: ${bad.length} frames > 3x median (${med.toFixed(0)} ms), ${(tot / 1000).toFixed(1)} s sampled; inclusive:`);
      for (const [k, v] of [...inc].sort((a, b) => b[1] - a[1]).slice(0, 12)) out.push(`- ${(v / 1000).toFixed(1)} s ${k}`);
    }
  }
} catch (e) { out.push('', `(no profile: ${String(e).slice(0, 80)})`); }
console.log(out.join('\n'));
