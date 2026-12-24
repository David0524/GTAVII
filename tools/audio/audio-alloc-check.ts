/**
 * Where audio's memory goes in the renderer, by Chrome allocator (memory-infra dumps over CDP, after forced GCs):
 * the page with the audio modules imported vs the real AudioSystem on Low warmed at Herald Square and running 25 s
 * (the bake and bank-pack workers retire after 15 s idle). Rows: partition_alloc array_buffer (AudioBuffers, typed
 * arrays), buffer (Blink), malloc (WebAudio/decoder internals, HRTF database), v8 main heap and worker isolates.
 * HF=1 instead lists every >= 32 kHz family's energy above 12 kHz (could it live at 24 kHz without loss?).
 *   npx tsx tools/audio/audio-alloc-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
const server = await createServer({ server: { port: 5233, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const page = await br.newPage(); await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5233/?audio=offline');
const bc = await br.newBrowserCDPSession(); const pc = await page.context().newCDPSession(page);
async function dump(): Promise<Record<string, number>> {
  for (let i = 0; i < 3; i++) { await pc.send('HeapProfiler.collectGarbage'); await new Promise((r) => setTimeout(r, 300)); }
  const events: any[] = []; bc.on('Tracing.dataCollected', (e: any) => events.push(...e.value));
  await bc.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } } as any, transferMode: 'ReportEvents' });
  await bc.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed' } as any);
  const done = new Promise((r) => bc.once('Tracing.tracingComplete', r)); await bc.send('Tracing.end'); await done;
  // pick the renderer: the process whose dump has 'blink_gc' / 'v8' with the largest v8
  const byPid = new Map<number, any>(); for (const e of events) if (e.ph === 'v' && e.args?.dumps?.allocators) byPid.set(e.pid, e.args.dumps.allocators);
  let best: any = null, bestV8 = -1; for (const [, a] of byPid) { const v = Object.keys(a).some((k) => k.startsWith('blink_gc')) ? 1 : 0; if (v > bestV8 || (v === bestV8 && Object.keys(a).length > Object.keys(best ?? {}).length)) { best = a; bestV8 = v; } }
  const out: Record<string, number> = {}; for (const [k, v] of Object.entries(best ?? {})) { const d = k.split('/').length; if (d > 3) continue; const sz = (v as any).attrs?.size?.value; if (sz) out[k] = parseInt(sz, 16) / 1048576; }
  return out;
}
await page.evaluate(async () => { await import(/* @vite-ignore */ '/src/audio/index.ts' as string); });
await new Promise((r) => setTimeout(r, 1500)); const a = await dump();
await page.evaluate(async () => { const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string); const { SCENARIOS } = await import(/* @vite-ignore */ '/src/audio/test/scenarios.ts' as string); const { MockSim } = await import(/* @vite-ignore */ '/src/audio/test/mockSim.ts' as string); const { CityMap } = await import(/* @vite-ignore */ '/src/audio/world/cityMap.ts' as string);
  const ctx = new AudioContext(); await ctx.resume().catch(() => {}); const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady(); const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
  const sc = SCENARIOS.find((x: any) => x.id === 'herald_rush'); const st = sc.start(new CityMap(streets)); const sim = new MockSim(streets, 1974, 40, 120); for (let k = 0; k < 300; k++) sim.update(0.1, { x: st.x, z: st.z }, sc.clock.minutes / 60); sys.bindSim(sim);
  const L = { position: [st.x, 1.8, st.z], forward: [st.dx, 0, st.dz], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L); await sys.settle?.(); (window as any).__sys = sys; setInterval(() => { sim.update(0.016, { x: st.x, z: st.z }, sc.clock.minutes / 60); sys.update(0.016, L); }, 16); });
await new Promise((r) => setTimeout(r, 3000));
if (process.env.HF) { const rows = await page.evaluate(async () => {
  const b = (window as any).__sys.debug.bank; const out: any[] = [];
  for (const [f, e] of b.entries) { const buf = e.buffers[0] as AudioBuffer; if (!buf || buf.sampleRate < 32000) continue;
    // energy above 12 kHz vs total: render through a 12 kHz 8th-order highpass in an OfflineAudioContext at the buffer's rate
    const hp = async () => { const oc = new OfflineAudioContext(1, buf.length, buf.sampleRate); const s = oc.createBufferSource(); s.buffer = buf; let n: AudioNode = s; for (let i = 0; i < 4; i++) { const q = oc.createBiquadFilter(); q.type = 'highpass'; q.frequency.value = 12000; n.connect(q); n = q; } n.connect(oc.destination); s.start(); return (await oc.startRendering()).getChannelData(0); };
    const x = buf.getChannelData(0), h = await hp(); let ex = 0, eh = 0; for (let i = 0; i < x.length; i++) { ex += x[i] * x[i]; eh += h[i] * h[i]; }
    out.push([f, buf.sampleRate, e.bytes, 10 * Math.log10(eh / (ex + 1e-20) + 1e-20)]); }
  return out.sort((p: any, q: any) => q[2] - p[2]); });
  let save = 0; for (const r of rows) { console.log(`${String(r[0]).padEnd(24)} ${r[1]} ${(r[2] / 1048576).toFixed(2)} MB  energy above 12 kHz ${r[3].toFixed(1)} dB`); if (r[3] < -45) save += r[2] * (1 - 24000 / r[1]); }
  console.log(`families at >= 32 kHz: ${rows.length}; at 24 kHz the ones with < -45 dB above 12 kHz would save ${(save / 1048576).toFixed(1)} MB`); await br.close(); await server.close(); process.exit(0); }
const hf = await page.evaluate(async () => { const b = (window as any).__sys?.debug?.bank ?? null; return b; });
void hf;
await new Promise((r) => setTimeout(r, 25000)); const b = await dump();
const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, (b[k] ?? 0) - (a[k] ?? 0), b[k] ?? 0] as const).filter((x) => Math.abs(x[1]) > 0.5).sort((x, y) => y[1] - x[1]);
for (const [k, d, v] of keys.slice(0, 30)) console.log(`${k.padEnd(60)} +${d.toFixed(1).padStart(6)} MB (now ${v.toFixed(1)})`);
await br.close(); await server.close();
