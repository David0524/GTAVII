/**
 * Real-time audio CPU: a live AudioContext (no harness suspends) playing a scene with the mock sim, CPU per thread from
 * /proc over SECS seconds. The number to compare with the x15 budget; cpu-table.ts splits it by component.
 *   npx tsx tools/audio/cpu-live.ts [quality=high] [scene=herald_rush] [json AudioSystem options, e.g. {"renderSize":128}]
 *   ROOT=<another checkout> measures that one.
 */
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { readdirSync, readFileSync } from 'node:fs';
const Q = process.argv[2] ?? 'high', SC = process.argv[3] ?? 'herald_rush', O = JSON.parse(process.argv[4] ?? '{}'), SECS = Number(process.env.SECS ?? 20), PORT = Number(process.env.PORT ?? 5244);
const server = await createServer({ root: process.env.ROOT ?? process.cwd(), server: { port: PORT, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message)); await p.addInitScript('window.__name=(f)=>f'); await p.goto(`http://127.0.0.1:${PORT}/?audio=offline`);
await p.evaluate(async ([q, scn, o]) => { const imp = (u: string) => import(/* @vite-ignore */ u); const { AudioSystem } = await imp('/src/audio/index.ts'), { SCENARIOS } = await imp('/src/audio/test/scenarios.ts'), { MockSim } = await imp('/src/audio/test/mockSim.ts'), { CityMap } = await imp('/src/audio/world/cityMap.ts');
  const sys: any = new AudioSystem({ quality: q, content: true, ...(o as object) }); await sys.whenReady(); const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
  const sc = SCENARIOS.find((x: any) => x.id === scn), st = sc.start(new CityMap(streets)); const sim = new MockSim(streets, 1974, 40, 120); sim.density = sc.traffic; sim.pedDensity = sc.peds; for (let k = 0; k < 300; k++) sim.update(0.1, { x: st.x, z: st.z }, sc.clock.minutes / 60);
  sys.bindSim(sim); sys.setClock(sc.clock.minutes, sc.clock.date); if (sc.weather) sys.setWeather(sc.weather); const L = { position: [st.x, 1.8, st.z], forward: [st.dx, 0, st.dz], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L); await sys.settle?.(); await sys.unlock?.().catch?.(() => {}); void sys.runtime.ctx.resume();
  setInterval(() => { sim.update(0.016, { x: st.x, z: st.z }, sc.clock.minutes / 60); sys.update(0.016, L); }, 16); (window as any).__sys = sys; }, [Q, SC, O] as const);
const thr = () => { const m: Record<string, number> = {}; for (const pid of readdirSync('/proc')) { if (!/^\d+$/.test(pid)) continue; try { const cl = readFileSync(`/proc/${pid}/cmdline`, 'utf8'); if (!/chrom|headless/i.test(cl)) continue; const ty = /--utility-sub-type=(\w+)/.exec(cl)?.[1] ?? /--type=(\w+)/.exec(cl)?.[1] ?? 'browser';
  for (const t of readdirSync(`/proc/${pid}/task`)) { const s = readFileSync(`/proc/${pid}/task/${t}/stat`, 'utf8'), e = s.lastIndexOf(')'), f = s.slice(e + 2).split(' '), n = `${ty}:${t === pid ? 'main' : s.slice(s.indexOf('(') + 1, e)}`; m[n] = (m[n] ?? 0) + (Number(f[11]) + Number(f[12])) * 10; } } catch { /* gone */ } } return m; };
await new Promise((r) => setTimeout(r, 6000)); const a = thr(), st0 = await p.evaluate(() => (window as any).__sys.runtime.ctx.currentTime); await new Promise((r) => setTimeout(r, SECS * 1000)); const c = thr();
const info = await p.evaluate(() => { const s = (window as any).__sys, x = s.runtime.ctx; const ps = x.playbackStats ?? x.playoutStats; return { state: x.state, t: x.currentTime, sr: x.sampleRate, block: x.renderQuantumSize ?? 128, base: x.baseLatency, out: x.outputLatency, voices: s.stats.voices.real, limiterClips: s.stats.mixer.clips, play: ps ? JSON.parse(JSON.stringify(ps)) : null }; });
const d = Object.keys(c).map((k) => [k, (c[k] - (a[k] ?? 0)) / (SECS * 1000)] as const).filter((x) => x[1] >= 0.004).sort((x, y) => y[1] - x[1]);
const aud = d.filter(([k]) => /audio/i.test(k)).reduce((s, x) => s + x[1], 0);
console.log(`${Q} ${SC} ${JSON.stringify(O)}: AUDIO THREADS ${aud.toFixed(3)} of a core | block ${info.block}, latency base ${(info.base * 1000).toFixed(1)} + out ${(info.out * 1000).toFixed(1)} ms, ${info.voices} voices, clock ran ${(info.t - st0).toFixed(1)} s in ${SECS}, ${info.state}, stats ${JSON.stringify(info.play)}`);
console.log('  ' + d.slice(0, 9).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(', '));
await b.close(); await server.close(); process.exit(0);
