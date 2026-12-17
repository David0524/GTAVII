/**
 * 15x baseline tables from tools/perf/x15.ts runs: per tier x view, the frame interval, CPU ms per frame by thread group
 * (main / workers / compositor+raster / GPU process = SwiftShader, the GPU proxy / audio), draws, passes, triangles,
 * heap and GC, the GL memory proxy; per tier, boot and download; the engine bench's subtractive savings; and the boot
 * variants (shadows=0, post=0, sound=0) against the same tier's day view.
 *   npx tsx tools/perf/x15report.ts <prefix: perf-out/x15-6d3a> > docs/perf/x15-baseline-<sha>.md
 */
import fs from 'node:fs';
const [,, prefix] = process.argv;
const TIERS = ['ultra', 'high', 'medium', 'low'];
const load = (p: string) => { try { return JSON.parse(fs.readFileSync(`${p}/x15.json`, 'utf8')); } catch { return null; } };
const f = (v: unknown, d = 1) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d) : '–');
const o: string[] = [];
const runs: Record<string, any> = {};
for (const t of TIERS) runs[t] = load(`${prefix}-${t}`) ?? load(`${prefix}-${t}-r`);
const any = Object.values(runs).find(Boolean);
if (!any) { console.error('no runs'); process.exit(1); }
o.push(`# 15x baseline · ${any.meta.sha} · SwiftShader 640x360`, '',
  'All CPU numbers are CPU ms per frame summed over each thread group (/proc per-thread ticks, 10 ms resolution, over the',
  `measurement window of ${any.meta.windowMs / 1000} s). **gpu = the GPU process (SwiftShader rasterizes on the CPU): a proxy for GPU cost, not GPU ms.**`,
  'audio = the renderer\'s audio threads (AudioWorklet + output), a fixed CPU share per second, not per frame; shown as % of one core.', '');
o.push('## Per tier and view', '',
  '| tier | view | frame p50 / p95 ms | total CPU ms/frame | main | workers | comp+raster | gpu (proxy) | audio % core | draws | passes (FB binds) | triangles | heap MB | GC ms / window | GL tex / buf MB |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const t of TIERS) {
  const r = runs[t]; if (!r) { o.push(`| ${t} | (no run) |`); continue; }
  for (const [v, x] of Object.entries<any>(r.results)) {
    if (!x || typeof x !== 'object' || !('p50' in x) || v.startsWith('bench-')) continue;
    const c = x.cpuPerFrameMs ?? {}, audioPct = c.audio != null ? (100 * c.audio * x.frames) / x.wallMs : null;
    o.push(`| ${t} | ${v} | ${f(x.p50, 0)} / ${f(x.p95, 0)} | **${f(x.cpuTotalPerFrameMs, 0)}** | ${f(c.main, 0)} | ${f(c.workers, 0)} | ${f(c['renderer-other'], 0)} | ${f(c.gpu, 0)} | ${f(audioPct, 0)} | ${f(x.glDraws, 0)} | ${f(x.fbBinds, 0)} | ${x.triangles != null ? (x.triangles / 1e6).toFixed(2) + ' M' : '–'} | ${f(x.heapMB, 0)} | ${x.gc ? `${x.gc.ms} (${x.gc.n}, max ${x.gc.maxMs})` : '–'} | ${f(x.glTexMB, 0)} / ${f(x.glBufMB, 0)} |`);
  }
}
o.push('', '## Per tier: idle, boot, memory', '', '| tier | idle CPU % of one core (all processes) | first playable s | boot MB / requests | CDP heap after GC MB | RSS MB by process |', '|---|---|---|---|---|---|');
for (const t of TIERS) {
  const r = runs[t]; if (!r) continue; const b = JSON.parse(r.meta.notes.boot ?? '{}');
  o.push(`| ${t} | ${f(r.results.idle?.cpuPct, 0)} | ${f(b.ttfpMs / 1000, 1)} | ${f(b.bootMB, 1)} / ${b.requests ?? '–'} | ${r.meta.notes.heapCdpMB ?? '–'} | ${r.meta.notes.rssMB ?? '–'} |`);
}
const db = any.meta.distBytes as Record<string, number>, tot = Object.values(db).reduce((a, b) => a + b, 0);
o.push('', `Download (dist, raw, no source maps): **${(tot / 1048576).toFixed(0)} MB**; ` + Object.entries(db).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / 1048576).toFixed(1)}`).join(', ') + ' MB.');
o.push('', '## Engine bench (?bench cases at the day view): saving = baseline p50 - case p50, frame interval ms', '');
const names = new Set<string>(); for (const t of TIERS) for (const row of runs[t]?.results?.bench ?? []) names.add(row.name);
o.push(`| case | ${TIERS.join(' | ')} |`, `|---|${TIERS.map(() => '---').join('|')}|`);
for (const n of names) {
  const cells = TIERS.map((t) => { const rows = runs[t]?.results?.bench ?? []; const base = rows[0]?.p50, row = rows.find((r: any) => r.name === n); return row && base ? (n === 'baseline' ? `${f(base, 0)}` : `${f(base - row.p50, 0)} (${f((100 * (base - row.p50)) / base, 0)}%)`) : '–'; });
  o.push(`| ${n} | ${cells.join(' | ')} |`);
}
o.push('', '## Boot variants vs the same tier (night view, the steady one: measured after day and dusk): saving in total CPU ms/frame and in the GPU proxy', '', `| variant | ${TIERS.join(' | ')} |`, `|---|${TIERS.map(() => '---').join('|')}|`);
for (const v of ['shadows0', 'post0', 'sound0', 'sim0', 'pbr0', 'props0', 'heroes0', 'lampspots0']) {
  const cells = TIERS.map((t) => {
    const b = runs[t]?.results?.night, x = load(`${prefix}-${t}-${v}`)?.results?.night; if (!b || !x) return '–';
    const d = b.cpuTotalPerFrameMs - x.cpuTotalPerFrameMs, g = (b.cpuPerFrameMs.gpu ?? 0) - (x.cpuPerFrameMs.gpu ?? 0);
    return `${f(d, 0)} (${f((100 * d) / b.cpuTotalPerFrameMs, 0)}%) · gpu ${f(g, 0)} · p50 ${f(b.p50, 0)}→${f(x.p50, 0)}`;
  });
  o.push(`| ${v} | ${cells.join(' | ')} |`);
}
o.push('', '## Game loop sections (FrameProfile, ms per frame, day view)', '', `| section | ${TIERS.join(' | ')} |`, `|---|${TIERS.map(() => '---').join('|')}|`);
const secs = new Set<string>(); for (const t of TIERS) for (const k of Object.keys(runs[t]?.results?.day?.sections ?? {})) secs.add(k);
for (const s of secs) o.push(`| ${s} | ${TIERS.map((t) => f(runs[t]?.results?.day?.sections?.[s], 2)).join(' | ')} |`);
console.log(o.join('\n'));
