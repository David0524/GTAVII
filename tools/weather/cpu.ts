/** What the weather costs the main thread a frame, part by part, walking and driving: npx tsx tools/weather/cpu.ts <dist> [tier=low] [m/s=1.6] [frames=400] */
import { chromium } from 'playwright'; import { serve } from './serve';
const [dist, tier = 'low', speed = '1.6', n = '400'] = process.argv.slice(2), { base, close } = await serve(dist);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 96, height: 54 } }); p.setDefaultTimeout(600_000); await p.addInitScript('globalThis.__name = (f) => f;');
await p.goto(`${base}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&seed=1974&autoq=0&warm=0&time=13:00&cam=-20,1.7,-70,0,0`); await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await p.evaluate('window.__T74.whenIdle()');
const cdp = process.argv[6] === 'profile' ? await p.context().newCDPSession(p) : null; if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start'); }
const r = await p.evaluate(async ([speed, n]) => {
  const T = (window as any).__T74, ms: Record<string, number> = {}, wrap = (o: any, f: string, k: string) => { const own = o[f]; o[f] = function (...a: unknown[]) { const t = performance.now(), v = own.apply(this, a); ms[k] = (ms[k] ?? 0) + performance.now() - t; return v; }; };
  for (const k of ['wetMap', 'windblown', 'steam', 'rain', 'shelter', 'streetGlow']) if (T[k]?.update) wrap(T[k], 'update', k);
  const tr = T.weatherMs; const f0 = T.drawnFrames; let z = -70; const builds = T.wetMap.stats.builds;
  const go = () => new Promise<void>((done) => { const t = () => { z -= speed / 60; T.setCamera(-20, 1.7, z, 0, 0); if (T.drawnFrames - f0 >= n) done(); else requestAnimationFrame(t); }; t(); });
  if (tr) { tr.sum = 0; tr.frames = 0; } await go(); const f = T.drawnFrames - f0; return { frames: f, whole: tr ? +(tr.sum / tr.frames).toFixed(3) : null, builds: T.wetMap.stats.builds - builds, metres: +(-70 - z).toFixed(0), ...Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, +(v / f).toFixed(3)])) };
}, [+speed, +n] as [number, number]);
console.log(tier, speed, 'm/s, ms a frame:', JSON.stringify(r)); if (cdp) { // self time of everything called below main's weather block (an unminified build: vite build --minify false)
  const { profile } = await cdp.send('Profiler.stop'), N = new Map(profile.nodes.map((x) => [x.id, x])), dt = profile.timeDeltas!, self = new Map<number, number>(); profile.samples!.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + dt[i]));
  const all = (id: number): number => (self.get(id) ?? 0) + (N.get(id)!.children ?? []).reduce((a, c) => a + all(c), 0), by = new Map<string, number>(), nm = (id: number) => N.get(id)!.callFrame.functionName || `(line ${N.get(id)!.callFrame.lineNumber})`;
  for (const x of profile.nodes) if ((x.children ?? []).some((c) => nm(c) === 'updateHaze') && !(x.children ?? []).some((c) => /frame/.test(nm(c)))) { by.set('the block itself', (by.get('the block itself') ?? 0) + (self.get(x.id) ?? 0)); for (const c of x.children!) { by.set(nm(c), (by.get(nm(c)) ?? 0) + all(c)); for (const d of N.get(c)!.children ?? []) by.set(`  ${nm(c)} > ${nm(d)}`, (by.get(`  ${nm(c)} > ${nm(d)}`) ?? 0) + all(d)); } }
  for (const [k, v] of [...by].sort((a, c) => c[1] - a[1]).slice(0, 30)) console.log((v / 1000 / r.frames).toFixed(4), k);
}
await b.close(); close();
