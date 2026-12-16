/**
 * Reduce a tools/perf/run.ts recording to per-phase numbers and hitch attribution.
 *   npx tsx tools/perf/analyze.ts perf-out/<run> [--dist=dist-perf]
 * Writes <run>/summary.json and <run>/report.md.
 *
 * Per phase: frames, rAF interval p50/p95/p99/worst, loop CPU (FrameProfile) p50/p95/p99/worst, hitches (interval > 3x
 * the phase median), long tasks (> 50 ms), GC pauses from the trace (MinorGC/MajorGC on the main thread), JS heap.
 * Attribution: CPU samples from the trace that fall inside main-thread tasks > 50 ms, mapped through the build's source
 * maps to src file + function: self time by leaf, and by the nearest frame in our own src/ (natives such as
 * getProgramParameter or bufferData are charged to the game function that called them).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { SourceMapConsumer } from 'source-map-js';

const dir = path.resolve(process.argv[2] ?? '.');
const ROOT = path.resolve(import.meta.dirname, '../..');
const probe = JSON.parse(fs.readFileSync(path.join(dir, 'probe.json'), 'utf8'));
const DIST = path.resolve(ROOT, process.argv.find((a) => a.startsWith('--dist='))?.slice(7) ?? probe.meta.dist ?? 'dist-perf');
const LONG = 50;
const bundles: Record<string, number[]> = {}; // newline offsets per bundle (LoAF gives char positions)
const lineCol = (f: string, pos: number) => {
  const nl = (bundles[f] ??= (() => { const t = fs.readFileSync(f, 'utf8'), a = [-1]; for (let i = t.indexOf('\n'); i >= 0; i = t.indexOf('\n', i + 1)) a.push(i); return a; })());
  let lo = 0, hi = nl.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (nl[m] < pos) lo = m; else hi = m - 1; }
  return { line: lo + 1, column: pos - nl[lo] - 1 };
};

const q = (a: number[], p: number) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const r1 = (v: number) => +v.toFixed(1);
const phases: string[] = probe.phases;
// phase windows in performance.now() ms
const win = phases.map((name, i) => ({ name, i, t0: probe.phaseAt[i][1] as number, t1: (probe.phaseAt[i + 1]?.[1] ?? Infinity) as number }));

// ------------------------------------------------------------------ trace
type TE = { name: string; ph: string; ts: number; dur?: number; pid: number; tid: number; cat: string; id?: string; args?: any };
let trace: TE[] = [];
const tracePath = path.join(dir, 'trace.json.gz');
if (fs.existsSync(tracePath)) trace = JSON.parse(zlib.gunzipSync(fs.readFileSync(tracePath)).toString()).traceEvents;
// the renderer main thread: the one that carries our perf: marks
const mark = trace.find((e) => e.name.startsWith('perf:') && e.cat.includes('user_timing'));
const mainPid = mark?.pid, mainTid = trace.find((e) => e.pid === mainPid && e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain')?.tid ?? mark?.tid;
// clock offset: trace ts (us) -> performance.now() (ms), from the marks
let off = 0;
if (mark) { const i = phases.indexOf(mark.name.slice(5)); if (i >= 0) off = probe.phaseAt[i][1] - mark.ts / 1000; }
const toNow = (ts: number) => ts / 1000 + off;
const onMain = (e: TE) => e.pid === mainPid && e.tid === mainTid;
// main-thread tasks. In headless SwiftShader the compositor reads the canvas back (Commit > GLES2::ReadPixels) inside the
// frame task: real GPUs composite without it, so that time is subtracted ("effective"); shader links (GetProgramiv) stay in.
const commits = trace.filter((e) => onMain(e) && e.ph === 'X' && (e.name === 'Commit' || e.name === 'GLES2::ReadPixels')).map((e) => [e.ts, e.ts + (e.dur ?? 0)]);
const shaderSync = trace.filter((e) => onMain(e) && e.ph === 'X' && /GetProgramiv|GetShaderiv|LinkProgram|CompileShader/.test(e.name)).map((e) => ({ t: toNow(e.ts), dur: (e.dur ?? 0) / 1000 }));
const allTasks = trace.filter((e) => onMain(e) && e.ph === 'X' && (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') && (e.dur ?? 0) > LONG * 1000).map((e) => {
  // readbacks nest (Commit > ReadPixels): subtract the outermost only
  const inside = commits.filter(([a, b]) => a >= e.ts && b <= e.ts + e.dur!).sort((x, y) => x[0] - y[0]);
  let sub = 0, end = -1; for (const [a, b] of inside) { if (a >= end) { sub += b - a; end = b; } else if (b > end) { sub += b - end; end = b; } }
  return { t0: toNow(e.ts), t1: toNow(e.ts + e.dur!), raw: e.dur! / 1000, dur: (e.dur! - sub) / 1000 };
});
const tasks = allTasks.filter((t) => t.dur > LONG);
const gcs = trace.filter((e) => onMain(e) && e.ph === 'X' && (e.name === 'MinorGC' || e.name === 'MajorGC')).map((e) => ({ kind: e.name, t: toNow(e.ts), dur: (e.dur ?? 0) / 1000 }));

// CPU samples: run.ts's per-phase CDP profiles of the page main thread (same TimeTicks clock as the trace, in us)
type Node = { id: number; parent?: number; children?: number[]; callFrame: { functionName: string; url: string; lineNumber: number; columnNumber: number } };
const nodes = new Map<number, Node>();
const samples: { t: number; node: number }[] = [];
{
  const pf = path.join(dir, 'profiles.json.gz');
  const profs: Record<string, { nodes: Node[]; startTime: number; samples: number[]; timeDeltas: number[] }> = fs.existsSync(pf) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(pf)).toString()) : {};
  let k = 0;
  for (const pr of Object.values(profs)) {
    const base = ++k * 10_000_000;
    for (const n of pr.nodes) nodes.set(base + n.id, { ...n, id: base + n.id, children: (n.children ?? []).map((c) => base + c) });
    let t = pr.startTime;
    pr.samples.forEach((sm, i) => { t += pr.timeDeltas[i] ?? 0; samples.push({ t: toNow(t), node: base + sm }); });
  }
  samples.sort((a, b) => a.t - b.t);
}
// sampling interval: the median spacing of consecutive samples (1 ms requested; SwiftShader load stretches it)
const SAMPLE_MS = (() => { const d: number[] = []; for (let i = 1; i < samples.length; i++) { const x = samples[i].t - samples[i - 1].t; if (x > 0 && x < 20) d.push(x); } return d.length ? q(d, 0.5) : 1; })();
// source maps
const maps = new Map<string, SourceMapConsumer | null>();
const consumer = (url: string) => {
  const base = url.split('/').pop()!.split('?')[0];
  if (!maps.has(base)) {
    const f = [path.join(DIST, 'assets', base + '.map'), path.join(DIST, base + '.map')].find((p) => fs.existsSync(p));
    maps.set(base, f ? new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) : null);
  }
  return maps.get(base)!;
};
const where = new Map<number, { fn: string; src: string; ours: boolean }>();
const locate = (id: number) => {
  let w = where.get(id); if (w) return w;
  const cf = nodes.get(id)!.callFrame;
  let src = cf.url ? cf.url.split('/').pop()! : '(native)', fn = cf.functionName || '(anonymous)';
  if (cf.url && cf.lineNumber >= 0) {
    const c = consumer(cf.url);
    if (c) { const o = c.originalPositionFor({ line: cf.lineNumber + 1, column: Math.max(0, cf.columnNumber) }); if (o.source) src = `${o.source.replace(/^.*?(?=(node_modules|src)\/)/, '')}:${o.line}`; }
  }
  w = { fn, src, ours: /^src\//.test(src) };
  where.set(id, w); return w;
};
const ownerOf = (id: number) => { for (let n: Node | undefined = nodes.get(id); n; n = n.parent !== undefined ? nodes.get(n.parent) : undefined) { const w = locate(n.id); if (w.ours) return w; } return null; };
{ // fill parents (CDP nodes give children; trace chunks give parent)
  for (const n of nodes.values()) for (const c of ((n as any).children ?? []) as number[]) { const k = nodes.get(c); if (k) k.parent = n.id; }
}
const IDLE = new Set(['(idle)', '(program)', '(garbage collector)', '(root)']);
const attribute = (ss: { t: number; node: number }[], k = 12) => {
  const dt = SAMPLE_MS;
  const leaf = new Map<string, number>(), own = new Map<string, number>();
  let gc = 0;
  for (const s of ss) {
    const n = nodes.get(s.node); if (!n) continue;
    const name = n.callFrame.functionName;
    if (name === '(garbage collector)') { gc++; continue; }
    if (IDLE.has(name)) continue;
    const w = locate(s.node); leaf.set(`${w.fn} @ ${w.src}`, (leaf.get(`${w.fn} @ ${w.src}`) ?? 0) + 1);
    const o = ownerOf(s.node); const ok = o ? `${o.fn} @ ${o.src}` : `(no src/ frame) ${w.fn} @ ${w.src}`; own.set(ok, (own.get(ok) ?? 0) + 1);
  }
  const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, n]) => ({ f, ms: r1(n * dt) }));
  return { sampleMs: r1(dt), leaf: top(leaf), owner: top(own), gcMs: r1(gc * dt) };
};
const inWin = <T extends { t: number }>(a: T[], t0: number, t1: number) => a.filter((x) => x.t >= t0 && x.t < t1);

// ------------------------------------------------------------------ per phase
type Frame = [number, number, number, number, number];
const frames: Frame[] = probe.frames;
const summary: any = { meta: probe.meta, backend: probe.backend, quality: probe.quality, load: probe.load, heapAfterGcMB: probe.meta.notes?.heapAfterGcMB ? Number(probe.meta.notes.heapAfterGcMB) : (probe.meta.notes?.heapEnd ? JSON.parse(probe.meta.notes.heapEnd).usedMB : null), phases: {} };
for (const w of win) {
  if (w.name === 'end') continue;
  const fs_ = frames.filter((f) => f[3] === w.i);
  if (!fs_.length) continue;
  const iv = fs_.map((f) => f[1]), cpu = fs_.map((f) => f[2]).filter((c) => c >= 0);
  const med = q(iv, 0.5), cmed = q(cpu, 0.5);
  // hitch: loop CPU > 3x the phase median and over a 60 Hz frame (the interval is SwiftShader raster; CPU transfers)
  const hitchCpu = Math.max(3 * cmed, 16.7);
  const ivHitches = fs_.filter((f) => f[1] > 3 * med).length;
  const hitches = fs_.filter((f) => f[2] > hitchCpu).map((f) => ({ t: r1(f[0] - w.t0), ms: r1(f[1]), cpu: r1(f[2]), sections: f[4] >= 0 ? Object.entries(probe.sections[f[4]] as Record<string, number>).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${r1(v)}`) : [] }));
  const lt = trace.length ? tasks.filter((t) => t.t0 >= w.t0 && t.t0 < w.t1).map((t) => [t.t0, t.dur, w.i]) : (probe.longTasks as number[][]).filter((l) => l[2] === w.i);
  const sh = shaderSync.filter((x) => x.t >= w.t0 && x.t < w.t1);
  const links = ((probe.links ?? []) as [number, number, number, string][]).filter((l) => l[2] === w.i);
  const byWhat = new Map<string, [number, number]>(); for (const [, ms, , what] of links) { const k = what.replace(/_\d+|#\d+/g, '#'); const e = byWhat.get(k) ?? [0, 0]; byWhat.set(k, [e[0] + 1, e[1] + ms]); }
  const loafs = (probe.loafs as any[]).filter((l) => l.phase === w.i);
  const heap = (probe.heap as number[][]).filter((h) => h[2] === w.i).map((h) => h[1]);
  const gc = gcs.filter((g) => g.t >= w.t0 && g.t < w.t1);
  // mean section cost over the phase
  const secSum = new Map<string, number>(); let secN = 0;
  for (const f of fs_) if (f[4] >= 0) { secN++; for (const [k, v] of Object.entries(probe.sections[f[4]] as Record<string, number>)) secSum.set(k, (secSum.get(k) ?? 0) + v); }
  const sections = [...secSum].map(([k, v]) => [k, r1(v / Math.max(1, secN))] as [string, number]).sort((a, b) => b[1] - a[1]);
  // attribution inside long main-thread tasks of this phase (trace), else over the whole phase
  const ptasks = tasks.filter((t) => t.t0 >= w.t0 - 1 && t.t0 < w.t1);
  const inLong = samples.filter((s) => s.t >= w.t0 && s.t < w.t1 && ptasks.some((t) => s.t >= t.t0 && s.t <= t.t1));
  const worstTask = [...ptasks].sort((a, b) => b.dur - a.dur)[0];
  summary.phases[w.name] = {
    seconds: r1((fs_[fs_.length - 1][0] - fs_[0][0]) / 1000), frames: fs_.length,
    interval: { p50: r1(med), p95: r1(q(iv, 0.95)), p99: r1(q(iv, 0.99)), worst: r1(Math.max(...iv)) },
    cpu: { p50: r1(cmed), p95: r1(q(cpu, 0.95)), p99: r1(q(cpu, 0.99)), worst: r1(Math.max(0, ...cpu)) },
    hitches: { count: hitches.length, rule: `loop CPU > ${r1(hitchCpu)} ms (3x median ${r1(cmed)}, min 16.7)`, intervalHitches: ivHitches, worst: hitches.sort((a, b) => b.cpu - a.cpu).slice(0, 8) },
    nodeSetups: (() => { const ss = ((probe.setups ?? []) as [number, number, string][]).filter((x) => x[1] === w.i); const m = new Map<string, number>(); for (const [, , what] of ss) { const k = what.replace(/_\d+|#\d+|:\d+/g, '#'); m.set(k, (m.get(k) ?? 0) + 1); } return { count: ss.length, top: [...m].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([what, n]) => ({ what, n })) }; })(),
    shaderLinks: { count: links.length, totalMs: r1(links.reduce((a, l) => a + l[1], 0)), worst: r1(Math.max(0, ...links.map((l) => l[1]))), top: [...byWhat].sort((a, b) => b[1][1] - a[1][1]).slice(0, 10).map(([k, [n, ms]]) => ({ what: k, n, ms: r1(ms) })) },
    shaderLinkWait: { count: sh.length, totalMs: r1(sh.reduce((a, x) => a + x.dur, 0)), worst: r1(Math.max(0, ...sh.map((x) => x.dur))) },
    longTasks: { count: lt.length, totalMs: r1(lt.reduce((s, l) => s + l[1], 0)), worst: r1(Math.max(0, ...lt.map((l) => l[1]))) },
    gc: { count: gc.length, totalMs: r1(gc.reduce((s, g) => s + g.dur, 0)), worst: r1(Math.max(0, ...gc.map((g) => g.dur))), major: gc.filter((g) => g.kind === 'MajorGC').length },
    draws: (() => { const d = ((probe.draws ?? []) as number[][]).filter((x) => x[3] === w.i); return d.length ? { callsP50: q(d.map((x) => x[1]), 0.5), callsMax: Math.max(...d.map((x) => x[1])), trisP50: q(d.map((x) => x[2]), 0.5) } : null; })(),
    heapMB: heap.length ? { start: heap[0], end: heap[heap.length - 1], max: Math.max(...heap) } : null,
    sections: sections.slice(0, 10),
    loafScripts: topLoaf(loafs),
    longTaskSamples: inLong.length ? attribute(inLong) : null,
    phaseSamples: attribute(inWin(samples, w.t0, w.t1), 10),
    worstTask: worstTask ? { ms: r1(worstTask.dur), at: r1(worstTask.t0 - w.t0), ...attribute(samples.filter((s) => s.t >= worstTask.t0 && s.t <= worstTask.t1), 8) } : null,
  };
}
function topLoaf(loafs: any[]) {
  const m = new Map<string, number>();
  for (const l of loafs) for (const s of l.scripts) {
    let k = `${s.fn || '(anon)'} ${s.src}`;
    const [, url, pos] = /^(.*):(\d+)$/.exec(s.src) ?? [];
    if (url && +pos >= 0) { // char position -> line/col via the bundle text, then the source map
      const base = url.split('/').pop()!; const f = path.join(DIST, 'assets', base);
      if (fs.existsSync(f)) { const c = consumer(url); const o = c?.originalPositionFor(lineCol(f, +pos)); if (o?.source) k = `${s.fn || '(anon)'} @ ${o.source.replace(/^.*?(?=(node_modules|src)\/)/, '')}:${o.line} [${s.type}]`; }
    }
    m.set(k, (m.get(k) ?? 0) + s.dur);
  }
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, ms]) => ({ f, ms: r1(ms) }));
}
fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify(summary, null, 1));

// ------------------------------------------------------------------ report
const L: string[] = [];
L.push(`# Perf run ${probe.meta.sha} · ${probe.quality} · ${probe.backend}`, '', `${probe.meta.when} · seed ${probe.meta.seed} · SwiftShader (relative numbers only)`, '');
L.push('| phase | s | frames | loop CPU p50 / p95 / p99 / worst ms | CPU hitches | long tasks (n / worst ms, effective) | shader link waits (n / ms) | GC n / total / worst ms | heap MB start→end (max) | rAF interval p50 / worst ms |', '|---|---|---|---|---|---|---|---|---|---|');
for (const [n, p] of Object.entries<any>(summary.phases)) L.push(`| ${n} | ${p.seconds} | ${p.frames} | ${p.cpu.p50} / ${p.cpu.p95} / ${p.cpu.p99} / **${p.cpu.worst}** | ${p.hitches.count} | ${p.longTasks.count} / ${p.longTasks.worst} | ${p.shaderLinks.count} / ${p.shaderLinks.totalMs} | ${p.gc.count} / ${p.gc.totalMs} / ${p.gc.worst} | ${p.heapMB ? `${p.heapMB.start}→${p.heapMB.end} (${p.heapMB.max})` : '-'} | ${p.interval.p50} / ${p.interval.worst} |`);
L.push('');
for (const [n, p] of Object.entries<any>(summary.phases)) {
  L.push(`## ${n}`, '', `Loop sections (mean ms/frame): ${p.sections.map(([k, v]: [string, number]) => `${k} ${v}`).join(' · ')}`, '');
  if (p.draws) L.push(`Draw calls p50 ${p.draws.callsP50} (max ${p.draws.callsMax}), triangles p50 ${(p.draws.trisP50 / 1e6).toFixed(2)} M`, '');
  if (p.hitches.worst.length) L.push('Worst hitches (t s into phase, rAF interval ms, loop CPU ms, top loop sections):', ...p.hitches.worst.map((h: any) => `- t=${(h.t / 1000).toFixed(1)} s · ${h.ms} ms · cpu ${h.cpu} · ${h.sections.join(', ')}`), '');
  if (p.nodeSetups?.count) L.push(`Node-material setup() calls in play (node graphs rebuilt after the first frame): ${p.nodeSetups.count}`, ...p.nodeSetups.top.map((o: any) => `- ×${o.n} ${o.what}`), '');
  if (p.shaderLinks.count) L.push(`Blocking shader program links (getProgramParameter > 2 ms), by object [material]:`, ...p.shaderLinks.top.map((o: any) => `- ${o.ms} ms ×${o.n} ${o.what}`), '');
  if (p.worstTask) L.push(`Worst main-thread task: ${p.worstTask.ms} ms at t=${(p.worstTask.at / 1000).toFixed(1)} s. By src/ owner:`, ...p.worstTask.owner.map((o: any) => `- ${o.ms} ms ${o.f}`), '');
  if (p.longTaskSamples) L.push(`All long tasks (> ${LONG} ms), CPU samples by src/ owner:`, ...p.longTaskSamples.owner.map((o: any) => `- ${o.ms} ms ${o.f}`), '', 'by leaf:', ...p.longTaskSamples.leaf.slice(0, 8).map((o: any) => `- ${o.ms} ms ${o.f}`), '');
  if (p.loafScripts.length) L.push('Long animation frames, script time:', ...p.loafScripts.map((o: any) => `- ${o.ms} ms ${o.f}`), '');
}
fs.writeFileSync(path.join(dir, 'report.md'), L.join('\n') + '\n');
console.log(L.slice(0, 16).join('\n'));
