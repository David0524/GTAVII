/**
 * Audio's memory share (PERF: JS heap 662 MB on Low against a 400 MB budget; iPhone jetsam). Headless Chromium, a real
 * AudioContext, the real AudioSystem on Low with narrative's content, at Herald Square at rush hour with the mock sim
 * driving traffic, for 90 s of play with scene lines, barks and a dispatch call. Three views, before audio exists vs
 * after (steady, and the peak seen while playing):
 *  1. Audio's own accounting: every decoded buffer it holds, by owner (procedural/recorded asset bank, noise tables,
 *     engine grains, voice banks, voice line cache, impulse responses).
 *  2. V8 (CDP Runtime.getHeapUsage): the JS heap, and ArrayBuffer backing stores (Int16 voice banks, grain data).
 *  3. The browser's processes' resident memory (what jetsam counts), summed over Chromium's processes.
 *   npx tsx tools/audio/audio-memory-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';

const MB = 1048576;
/** Resident memory of every Chromium process this test started (children of the browser process). */
/** Resident MB by Chromium process type (renderer, audio service, gpu, browser, other utility). */
function rssByType(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of execSync('ps -eo rss=,args=').toString().trim().split('\n').map((x) => x.trim()).filter((x) => /chrom|headless_shell/i.test(x) && !/ps -eo/.test(x))) {
    const t = /--type=renderer/.test(l) ? 'renderer' : /audio\.mojom|AudioService/.test(l) ? 'audio service' : /--type=gpu/.test(l) ? 'gpu' : /--type=utility/.test(l) ? 'utility' : /--type=/.test(l) ? 'other' : 'browser';
    out[t] = (out[t] ?? 0) + Number(l.split(/\s+/)[0]) / 1024;
  }
  return out;
}
function chromeRssMB(_root?: number): number {
  // Every Chromium process on the machine (only this test's browser runs here): resident set, MB.
  const out = execSync('ps -eo rss=,args=').toString().trim().split('\n').map((l) => l.trim()).filter((l) => /chrom|headless_shell/i.test(l) && !/ps -eo/.test(l));
  return out.reduce((s, l) => s + Number(l.split(/\s+/)[0]), 0) / 1024;
}

async function main() {
  const server = await createServer({ server: { port: 5227, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', process.env.JSFLAGS ? '--js-flags=--expose-gc ' + process.env.JSFLAGS : '--js-flags=--expose-gc'] });
  const browserPid = 0;
  const page = await br.newPage(); const cdp = await page.context().newCDPSession(page);
  await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5227/?audio=offline');
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const h: any = await cdp.send('Runtime.getHeapUsage'); return { js: h.usedSize / MB, backing: (h.backingStorageSize ?? 0) / MB, embedder: (h.embedderHeapUsedSize ?? 0) / MB }; };
  // Baseline: the page with the audio modules imported but no AudioSystem (module code is not audio's data).
  await page.evaluate(async () => { await import(/* @vite-ignore */ '/src/audio/index.ts' as string); await import(/* @vite-ignore */ '/src/audio/test/scenarios.ts' as string); await import(/* @vite-ignore */ '/src/audio/test/mockSim.ts' as string); });
  await new Promise((r) => setTimeout(r, 2000)); const h0 = await heap(), r0 = chromeRssMB(browserPid); const t0 = rssByType();
  const acct = () => page.evaluate(() => (window as any).__acct());
  const phases: [string, number][] = []; const ph = async (name: string, fn: () => Promise<unknown>) => { await fn(); await heap(); await new Promise((r) => setTimeout(r, 1500)); phases.push([name, rssByType().renderer ?? 0]); };
  // PERF's measure: V8's sampling heap profiler on the main isolate, collected objects included, from before the
  // AudioSystem exists to the end of play; audio's share = samples whose stack has a /src/audio/ frame.
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true } as any);
  phases.push(['page + audio modules', t0.renderer ?? 0]);
  await ph('new AudioSystem + worklets (whenReady)', () => page.evaluate(async () => { const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string); const ctx = new AudioContext(); await ctx.resume().catch(() => {}); const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady(); (window as any).__sys = sys; }));
  await ph('load(streets): geometry, boot groups, content, voice manifest', () => page.evaluate(async () => { const sys = (window as any).__sys; const streets = await fetch('/data/streets.json').then((x) => x.json()); (window as any).__streets = streets; await sys.load({ streets }); }));
  await ph('mock traffic sim (test only, not audio)', () => page.evaluate(async () => { const { SCENARIOS } = await import(/* @vite-ignore */ '/src/audio/test/scenarios.ts' as string); const { MockSim } = await import(/* @vite-ignore */ '/src/audio/test/mockSim.ts' as string); const { CityMap } = await import(/* @vite-ignore */ '/src/audio/world/cityMap.ts' as string); const streets = (window as any).__streets; const sc = SCENARIOS.find((x: any) => x.id === 'herald_rush'); const st = sc.start(new CityMap(streets)); const sim = new MockSim(streets, 1974, 40, 120); sim.density = sc.traffic; sim.pedDensity = sc.peds; for (let k = 0; k < 300; k++) sim.update(0.1, { x: st.x, z: st.z }, sc.clock.minutes / 60); (window as any).__sc = { sc, st, sim }; }));
  await ph('bindSim + prewarm + settle (district groups baked/decoded)', () => page.evaluate(async () => { const sys = (window as any).__sys, { sc, st, sim } = (window as any).__sc; sys.bindSim(sim); sys.setClock?.(sc.clock.minutes, sc.clock.date); const L = { position: [st.x, 1.8, st.z], forward: [st.dx, 0, st.dz], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L); await sys.settle?.();
    let tick = 0; setInterval(() => { sim.update(0.016, { x: st.x, z: st.z }, sc.clock.minutes / 60); sys.update(0.016, L); tick++; }, 16);
    (window as any).__acct = () => { const s = (window as any).__sys.stats; return { bankDecoded: s.bank.decodedBytes ?? 0, bankBudget: s.bank.budget ?? 0, bankResident: s.bank.residentBytes ?? 0, noise: s.bank.noiseBytes ?? 0, grains: s.engineGrains?.bytes ?? 0, voiceBanks: s.speech?.bankBytes ?? 0, voicePeak: s.speech?.peakBankBytes ?? 0, voiceLines: s.speech?.cachedBytes ?? 0, bakesWorker: s.bank.bakesWorker ?? 0, bakesInline: s.bank.bakesInline ?? 0, ir: 0, voicesReal: s.voices?.real ?? 0, tick }; }; }));
  if (process.env.EXP === 'terminate') await ph('EXPERIMENT: bake worker terminated', () => page.evaluate(() => { const b = (window as any).__sys.debug.bank; b.worker?.terminate(); b.worker = null; }));
  const t1 = rssByType(); await heap();
  const peak: Record<string, number> = {}; let rPeak = 0, hPeak = { js: 0, backing: 0 };
  const sample = async () => { const a = await acct(); for (const [k, v] of Object.entries(a)) peak[k] = Math.max(peak[k] ?? 0, v as number); rPeak = Math.max(rPeak, chromeRssMB(browserPid)); };
  // 90 s of play: scene lines, barks from the street pools, a dispatch call.
  await page.evaluate(() => { const sys = (window as any).__sys; void sys.preloadDialogue(['dlg.m01_offer']); });
  for (let i = 0; i < 18; i++) {
    await page.evaluate(async (i) => { const sys = (window as any).__sys; const dlg = sys.dialogue.system; const pools = ['commuter', 'garment', 'cab_driver', 'deuce'];
      void dlg.barkFrom(pools[i % 4], ['idle', 'greet', 'player_running', 'collision'][i % 4], [3, 1.6, 3]);
      if (i % 6 === 0) { const d = sys.dispatch; d.sayPool('police_radio', 'idle', null); }
      if (i >= 6 && i < 12) { const s = await dlg.script('dlg.m01_offer'); const l = s?.lines?.[i - 6]; if (l) void dlg.play('dlg.m01_offer', l.id); } }, i);
    await new Promise((r) => setTimeout(r, 5000)); await sample();
    if (i % 6 === 5) { const h = await heap(); hPeak = { js: Math.max(hPeak.js, h.js), backing: Math.max(hPeak.backing, h.backing) }; }
  }
  // OPT_STATUS=1 (with JSFLAGS=--allow-natives-syntax): which tier the per-frame functions reached (V8 status bits: 32 Maglev, 64 TurboFan).
  if (process.env.OPT_STATUS) console.log('opt status', await page.evaluate(() => { const s = (window as any).__sys, st = new Function('f', 'return %GetOptimizationStatus(f)') as (f: unknown) => number; const P = (o: any, m: string) => Object.getPrototypeOf(o)[m];
    const fs: [string, unknown][] = [['vehicles.update', P(s.vehicles, 'update')], ['vehicles.vehicleEvents', P(s.vehicles, 'vehicleEvents')], ['footsteps.update', P(s.footsteps, 'update')], ['ambience.update', P(s.ambience, 'update')], ['ambience.events', P(s.ambience, 'events')], ['canyon.analyze', P(s.canyon, 'analyze')], ['vm.update', P(s.vm, 'update')], ['sys.update', P(s, 'update')]];
    return fs.map(([n, f]) => { const v = typeof f === 'function' ? st(f) : -1; return `${n}=${v}`; }).join(' '); }));
  const prof: any = (await cdp.send('HeapProfiler.stopSampling')).profile; const byFn = new Map<string, number>(), byCallee = new Map<string, number>(); let audioB = 0, allB = 0;
  const walk = (n: any, inAudio: boolean, top: string) => { const here = /\/src\/audio\//.test(n.callFrame.url) && !/\/src\/audio\/test\//.test(n.callFrame.url) /* the harness mock sim is not audio */, a = (inAudio || here) && !/\/src\/audio\/test\//.test(n.callFrame.url), t = here ? `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/^.*\/src\/audio\//, '')}:${n.callFrame.lineNumber + 1}` : top; allB += n.selfSize; if (a) { audioB += n.selfSize; if (n.selfSize) { byFn.set(t, (byFn.get(t) ?? 0) + n.selfSize); if (!here) { const k = `${t} <- ${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/^.*\//, '')}`; byCallee.set(k, (byCallee.get(k) ?? 0) + n.selfSize); } } } for (const c of n.children ?? []) walk(c, a, t); };
  walk(prof.head, false, '');
  const a = await acct(), h1 = await heap(), r1 = chromeRssMB(browserPid); const t2 = rssByType();
  const f = (x: number) => (x / MB).toFixed(1).padStart(6);
  console.log(`Audio on Low, Herald Square rush hour, 90 s of play (${a.tick} updates; ${a.voicesReal} voices playing at the end)`);
  console.log('1. audio\'s own accounting (MB)              steady    peak');
  const rows: [string, string][] = [['asset bank: procedural + recorded one-shots/loops (float)', 'bankDecoded'], ['  of which always resident', 'bankResident'], ['noise tables', 'noise'], ['engine grains (recorded engines)', 'grains'], ['voice banks (16-bit, budget 16 MB)', 'voiceBanks'], ['voice line cache (16-bit, budget 6 MB)', 'voiceLines'], ['impulse responses (convolvers)', 'ir']];
  for (const [n, k] of rows) console.log(`  ${n.padEnd(58)} ${f(a[k])}  ${f(k === 'voiceBanks' ? Math.max(peak[k], a.voicePeak) : peak[k])}`);
  const tot = a.bankDecoded + a.noise + a.grains + a.voiceBanks + a.voiceLines + a.ir, totPeak = peak.bankDecoded + peak.noise + peak.grains + Math.max(peak.voiceBanks, a.voicePeak) + peak.voiceLines + peak.ir;
  console.log(`  ${'total'.padEnd(58)} ${f(tot)}  ${f(totPeak)}   (asset bank budget on Low: ${(a.bankBudget / MB).toFixed(0)} MB)`);
  console.log(`1b. main-thread allocation (sampled, collected included), load + 90 s: audio ${(audioB / MB).toFixed(1)} MB of ${(allB / MB).toFixed(1)} MB; bakes in the worker ${a.bakesWorker}, inline ${a.bakesInline}`);
  for (const [fn, b] of [...byFn].sort((p, q) => q[1] - p[1]).slice(0, 8)) console.log(`     ${(b / MB).toFixed(1).padStart(5)} MB  ${fn}`);
  // PROFILE_DETAIL=1: what non-audio frames (builtins, Web Audio bindings) allocate under each audio function.
  if (process.env.PROFILE_DETAIL) for (const [k, b] of [...byCallee].sort((p, q) => q[1] - p[1]).slice(0, 25)) console.log(`       ${(b / MB).toFixed(1).padStart(5)} MB  ${k}`);
  console.log(`2. V8: JS heap ${h0.js.toFixed(1)} -> ${h1.js.toFixed(1)} MB (+${(h1.js - h0.js).toFixed(1)}; peak ${hPeak.js.toFixed(1)}); ArrayBuffer backing stores ${h0.backing.toFixed(1)} -> ${h1.backing.toFixed(1)} MB (+${(h1.backing - h0.backing).toFixed(1)}; peak ${hPeak.backing.toFixed(1)})`);
  console.log(`3. Chromium resident memory (all processes): ${r0.toFixed(0)} -> ${r1.toFixed(0)} MB (+${(r1 - r0).toFixed(0)}; peak +${(rPeak - r0).toFixed(0)})`);
  console.log('   renderer by phase:'); let prev = phases[0][1]; for (const [n, v] of phases) { console.log(`     ${n.padEnd(62)} ${v.toFixed(0).padStart(5)} MB (${v - prev >= 0 ? '+' : ''}${(v - prev).toFixed(0)})`); prev = v; }
  console.log(`     ${'90 s of play'.padEnd(62)} ${(t2.renderer ?? 0).toFixed(0).padStart(5)} MB (${((t2.renderer ?? 0) - prev).toFixed(0)})`);
  for (const k of new Set([...Object.keys(t0), ...Object.keys(t2)])) console.log(`   ${k.padEnd(14)} ${(t0[k] ?? 0).toFixed(0).padStart(5)} -> loaded+warm ${(t1[k] ?? 0).toFixed(0).padStart(5)} -> after 90 s ${(t2[k] ?? 0).toFixed(0).padStart(5)} MB`);
  const fams = await page.evaluate(() => { const b = (window as any).__sys.debug.bank; return [...b.entries.entries()].map(([f, e]: any) => [f, e.group, e.bytes, e.buffers[0]?.sampleRate ?? 0, e.buffers.length, +(e.buffers.reduce((s: number, x: AudioBuffer) => s + x.duration, 0)).toFixed(1), e.buffers[0]?.numberOfChannels ?? 1]).sort((x: any, y: any) => y[2] - x[2]); });
  console.log('asset bank, largest families: family, group, MB, rate, variants, seconds, channels');
  for (const r of fams.slice(0, 22)) console.log(`  ${String(r[0]).padEnd(26)} ${String(r[1]).padEnd(12)} ${(r[2] / MB).toFixed(2).padStart(5)} ${r[3]} x${r[4]} ${r[5]}s ${r[6]}ch`);
  console.log(`  (${fams.length} families)`);
  await br.close(); await server.close();
}
void main();
