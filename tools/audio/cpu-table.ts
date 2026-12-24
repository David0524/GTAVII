/**
 * Per-component audio CPU table (docs/perf/x15-plans/audio.md step 1): offline renders of a scene with every worklet
 * processor's process() timed from a pre-module injected into the worklet scope (no change to shipping code).
 * Timer: performance.now if the scope has it, else Date.now: 1 ms steps, but unbiased when summed over 10^4+ calls.
 * "native" = render time - worklets - main-thread updates. Shares are of one core (render ms / audio ms).
 *
 *   npx tsx tools/audio/cpu-table.ts [quality=high] [scene,scene]     OPT='{"cull":false}' passes render options
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { readdirSync, readFileSync } from 'node:fs';
const Q = process.argv[2] ?? 'high', SC = (process.argv[3] ?? 'herald_rush,side_3am').split(','), SECS = Number(process.env.SECS ?? 10), RUNS = Number(process.env.RUNS ?? 3), OPT = JSON.parse(process.env.OPT ?? '{}');
/** CPU ms so far per thread name, over every Chromium process (10 ms ticks): the audio threads apart from the main thread and its mock city. */
const threads = () => { const m: Record<string, number> = {}; for (const pid of readdirSync('/proc')) { if (!/^\d+$/.test(pid)) continue; try { if (!/chrom|headless/i.test(readFileSync(`/proc/${pid}/cmdline`, 'utf8'))) continue;
  for (const t of readdirSync(`/proc/${pid}/task`)) { const st = readFileSync(`/proc/${pid}/task/${t}/stat`, 'utf8'), e = st.lastIndexOf(')'), f = st.slice(e + 2).split(' '), n = t === pid ? 'main:' + (/--type=(\w+)/.exec(readFileSync(`/proc/${pid}/cmdline`, 'utf8'))?.[1] ?? 'browser') : st.slice(st.indexOf('(') + 1, e); m[n] = (m[n] ?? 0) + (Number(f[11]) + Number(f[12])) * 10; } } catch { /* gone */ } } return m; };
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
const server = await createServer({ server: { port: 5241, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.addInitScript(() => {
  const w = window as any; w.__cpu = null; w.__nodes = {}; w.__name = (f: unknown) => f;
  const src = `const now = globalThis.performance?.now ? () => performance.now() : () => Date.now(); const T = globalThis.__T = {};
    const SKIP = /^$/; const reg = registerProcessor; globalThis.registerProcessor = (name, C) => { const pr = C.prototype.process; const t = T[name] = { ms: 0, calls: 0, inst: 0, silent: 0 };
      const skip = SKIP.test(name); C.prototype.process = function (i, o, q) { if (skip) return true; if (!this.__seen) { this.__seen = 1; t.inst++; } const a = now(); const r = pr.call(this, i, o, q); t.ms += now() - a; t.calls++;
        const c = o[0] && o[0][0]; let z = true; if (c) for (let k = 0; k < c.length; k += 9) if (Math.abs(c[k]) > 1e-6) { z = false; break; } if (z) t.silent++; return r; }; reg(name, C); };
    reg('t74-probe', class extends AudioWorkletProcessor { constructor() { super(); this.port.onmessage = () => this.port.postMessage({ T, clock: globalThis.performance?.now ? 'performance' : 'Date' }); } process() { return true; } });`;
  const url = () => URL.createObjectURL(new Blob([src.replace('SKIP = /^$/', `SKIP = /${w.__skip ?? '^$'}/`)], { type: 'text/javascript' })); const add = AudioWorklet.prototype.addModule;
  AudioWorklet.prototype.addModule = async function (u: string, o?: any) { if (!(this as any).__pre) { (this as any).__pre = 1; await add.call(this, url()); } return add.call(this, u, o); };
  const start = OfflineAudioContext.prototype.startRendering;
  OfflineAudioContext.prototype.startRendering = async function () {
    let probe: AudioWorkletNode | null = null; try { probe = new AudioWorkletNode(this, 't74-probe'); } catch { /* */ }
    const out = await start.call(this); if (probe) { w.__cpu = await new Promise((r) => { probe!.port.onmessage = (e) => r(e.data); probe!.port.postMessage(0); setTimeout(() => r(null), 3000); }); } return out; };
  for (const k of Object.getOwnPropertyNames(BaseAudioContext.prototype)) if (/^create(?!Buffer$|PeriodicWave)/.test(k)) { const f = (BaseAudioContext.prototype as any)[k]; (BaseAudioContext.prototype as any)[k] = function (...a: unknown[]) { w.__nodes[k.slice(6)] = (w.__nodes[k.slice(6)] ?? 0) + 1; return f.apply(this, a); }; }
});
if (process.env.PATCH) await p.addInitScript(process.env.PATCH); // experiments: JS run in the page before the game's
await p.goto('http://127.0.0.1:5241/?audio=offline'); await p.waitForFunction(() => (window as any).__T74AUDIO?.ready);
for (const sc of SC) {
  const runs: any[] = [];
  for (let k = 0; k < RUNS; k++) { const c0 = threads(); const r: any = await p.evaluate(async ([sc, q, s, o]) => { const w = window as any; w.__nodes = {}; w.__cpu = null; const r = await w.__T74AUDIO.render(sc, { seconds: s, still: true, quality: q, ...(o as object) }); return { ms: r.renderMs, cpu: w.__cpu, nodes: w.__nodes, t: r.stats?.timing, voices: r.stats?.voices }; }, [sc, Q, SECS, OPT] as const); const c1 = threads(); r.th = Object.fromEntries(Object.keys(c1).map((k) => [k, c1[k] - (c0[k] ?? 0)])); runs.push(r); }
  const core = (ms: number) => (ms / (SECS * 1000)).toFixed(3); const tot = med(runs.map((r) => r.ms)); console.log(`\n${sc} ${Q}: ${core(tot)} of a core (clock ${runs[0].cpu?.clock}); voices ${JSON.stringify(runs[0].voices)?.slice(0, 160)}`);
  const names = [...new Set(runs.flatMap((r) => Object.keys(r.th)))], th = names.map((n) => [n, med(runs.map((r) => r.th[n] ?? 0))] as const).filter((x) => x[1] >= 50).sort((x, y) => y[1] - x[1]);
  console.log(`  CPU by thread (render + load): ${th.map(([n, v]) => `${n} ${core(v)}`).join(', ')}`);
  const T0 = runs[0].cpu?.T ?? {}; let sum = 0;
  const rows = Object.keys(T0).map((n) => ({ n, ms: med(runs.map((r) => r.cpu.T[n].ms)), ...{ inst: T0[n].inst, calls: T0[n].calls, silent: T0[n].silent } })).filter((r) => r.calls).sort((x, y) => y.ms - x.ms);
  for (const r of rows) { sum += r.ms; console.log(`  ${r.n.padEnd(14)} ${core(r.ms)}  ${(100 * r.ms / tot).toFixed(0).padStart(3)}%  instances ${String(r.inst).padStart(3)}, avg live ${(r.calls / (SECS * 375)).toFixed(1).padStart(4)}, silent output ${(100 * r.silent / r.calls).toFixed(0).padStart(3)}% of blocks`); }
  console.log(`  worklets ${core(sum)}; the rest (native nodes, JS/native crossing, main-thread updates) ${core(tot - sum)}; timing ${JSON.stringify(runs[0].t)?.slice(0, 200)}`);
  console.log(`  native nodes created: ${Object.entries(runs[0].nodes).sort((x: any, y: any) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
await b.close(); await server.close(); process.exit(0);
