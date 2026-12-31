/**
 * The own renderer's test bench: one browser with the built game that stays open, and short commands that talk to it.
 *   npx tsx tools/engine/bench.ts open --dist=<dist> [--view=jam_night] [--q=extra&params] [--port=9333]     (leave it running)
 *   npx tsx tools/engine/bench.ts eval '<javascript>'          prints what it returns
 *   npx tsx tools/engine/bench.ts ready [--min=20]             waits until the scene is complete; 'open?' says what is missing now
 *   npx tsx tools/engine/bench.ts state                        loaded? frames, waiting work, errors
 *   npx tsx tools/engine/bench.ts shot --out=x.png [--size=1920x1080] [--js='<run before>'] [--frames=3]
 * WebGPU on SwiftShader, through tools/integration/wgpuProbe.js. Pictures are the game's, times are this processor's.
 */
import { chromium, type Page } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const [cmd, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.filter((a) => a.startsWith('--')).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), port = Number(opt.port ?? 9333);
const VIEWS: Record<string, { cam: number[]; time: string; weather: string }> = { jam_night: { cam: [-14.6, 1.343, -24.6, 81.976, 3.103], time: '22:30', weather: 'clear' } }; // docs/look/views.json, look critic
if (cmd === 'open') {
  const DIST = path.resolve(opt.dist), v = VIEWS[opt.view ?? 'jam_night'], T: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg' };
  const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ ...(opt.exe ? { executablePath: path.resolve(opt.exe), env: { ...process.env, GALLIUM_OVERRIDE_CPU_CAPS: 'avx' } /* with all it finds, Mesa's compiled code died of an unknown instruction on one host */ } : {}), args: [...(opt.exe ? ['--no-sandbox', '--disable-gpu-sandbox'] : []), `--remote-debugging-port=${port}`, '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 192, height: 108 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log(`PAGEERROR ${e.message.slice(0, 400)}`)); const said = new Set<string>(); p.on('console', (m) => { if (said.has(m.text().slice(0, 80)) || said.size > 40) return; said.add(m.text().slice(0, 80)); if (/Failed to create/.test(m.text())) console.log(`FAULT, pictures of this page prove nothing: ${m.text().slice(0, 300)}`); if (m.type() === 'error' || (m.type() === 'warning' && !/deprecat|powerPreference/.test(m.text()))) console.log(`${m.type()}: ${m.text().slice(0, 600)}`); });
  await p.addInitScript('globalThis.__name = (f) => f;'); await p.addInitScript({ path: path.join(import.meta.dirname, '../integration/wgpuProbe.js') });
  const q = new URLSearchParams({ quality: opt.tier ?? 'high', look: 'hdr', gi: '1', clouds: 'clear', fresh: '1', title: '0', hud: '0', minimap: '0', sound: '0', seed: '1974', autoq: '0', adaptive: '0', warm: '0', timescale: '0', time: v.time, weather: v.weather, cam: v.cam.join(','), ...Object.fromEntries(new URLSearchParams(opt.q ?? '')) });
  await p.goto(`http://127.0.0.1:${(srv.address() as { port: number }).port}/?${q}`); await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0', undefined, { timeout: 180_000 });
  await p.evaluate((c) => { const T = (window as any).__T74; if (T.ui) T.ui.playCutscene = async (_i: string, o: any = {}) => { o.onEnd?.(true); return true; }; T.setCamera(...c); }, v.cam);
  console.log('open'); await new Promise(() => {});
}
const b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`), page = b.contexts()[0].pages()[0] as Page; page.setDefaultTimeout(Number(opt.wait ?? 100) * 1000);
// a lost device makes the game reload itself on WebGL2, where nothing of ours runs: such a page proves nothing
const real = async () => { const s = await page.evaluate('[window.__T74?.backend, window.__wgpu?.lost?.length ?? 0]') as [string, number]; if (s[0] !== 'webgpu' || s[1]) { console.log(`NOT on WebGPU any more: ${s}`); await b.close(); process.exit(3); } };
if (!opt.anyway) await real();
// the opening scene starts by itself in a long run and flies the camera away (look critic's spots.ts)
await page.evaluate(`(() => { const T = __T74; if (T.ui && !window.__noScenes) { window.__noScenes = true; T.ui.playCutscene = async (_i, o = {}) => { o.onEnd?.(true); return true; }; } if (T.screen === 'cutscene') T.ui.cinema.stop(true); })()`);
const frames = async (n: number) => { const k = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 50 }); };
/** what is still missing in the picture: TIMING's rule (tools/timing/pair.ts on claude/timing-74, from PERF's frontsready.ts); all zero = complete.
 *  `light`: the baked light is in whole; without it the game's eye opens to its limit and the picture is up to three times too bright (look critic, December 30) */
const OPEN = `(() => { const T = __T74, G = T.gi, H = T.world.heroes, all = H ? [...H.heroes.values()] : [], L = T.lampShadows; return { fronts: all.filter((h) => !h.gone && (!h.group || h.pending !== undefined || (H.heroIds && !H.heroIds.has(h.id)))).length, set: H?.next ? 1 : 0, close: H?.closeNext ? 1 : 0, build: H?.nextBuild || H?.closeQueued ? 1 : 0, world: T.world.idle ? 0 : 1, put: T.builds?.skipped ? 1 : 0, links: T.links?.pending?.() ?? 0, light: !G || ((G.slices = 9999), G.settled ?? (G.mix === 1 && !G.busy)) ? 0 : 1, eye: G && Math.abs(G.ev - G.evWant) > 0.02 ? 1 : 0, maps: L ? L.stats.waiting + L.slots.filter((s) => s.id >= 0 && s.fade < 1).length : 0 }; })()`;
if (cmd === 'ready') { // [--min=20]: waits until nothing is open three times running
  const end = Date.now() + Number(opt.min ?? 20) * 60000; let good = 0, last = ''; while (good < 3 && Date.now() < end) { const o = await page.evaluate(OPEN) as Record<string, number>; good = Object.values(o).some(Boolean) ? 0 : good + 1; last = JSON.stringify(o); await real(); await page.waitForTimeout(3000); } console.log(good >= 3 ? 'complete' : `NOT complete ${last}`, await page.evaluate('__T74.drawnFrames'), 'frames');
}
if (cmd === 'open?') console.log(JSON.stringify(await page.evaluate(OPEN)));
if (cmd === 'leaks') { // [--from=0] [--to=10] [--min=6]: at each crossing wait until complete, then leaks.js; one line each
  const list = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'crossings.json'), 'utf8')).at as [number, number][], js = fs.readFileSync(path.join(import.meta.dirname, 'leaks.js'), 'utf8');
  for (let k = Number(opt.from ?? 0); k < Math.min(list.length, Number(opt.to ?? 10)); k++) {
    const [x, z] = list[k]; await page.evaluate(`(() => { const T = __T74; T.setCamera(${x}, (T.surfaceAt(${x}, ${z}) ?? 0) + 1.65, ${z}, 0, 0); })()`); await frames(4); const end = Date.now() + Number(opt.min ?? 6) * 60000; let good = 0, o: Record<string, number> = {};
    while (good < 3 && Date.now() < end) { o = await page.evaluate(OPEN) as Record<string, number>; good = Object.values(o).some(Boolean) ? 0 : good + 1; await real(); await page.waitForTimeout(2000); }
    const r = await page.evaluate(js) as { points: number; behindWalls: number; leaks: number; worst: number[][] }[], sum = (f: 'points' | 'behindWalls' | 'leaks') => r.reduce((n, q) => n + q[f], 0);
    console.log(JSON.stringify({ crossing: k, at: [x, z], complete: good >= 3, ...(good >= 3 ? {} : { open: o }), lamps: r.length, points: sum('points'), behindWalls: sum('behindWalls'), leaks: sum('leaks'), worst: r.flatMap((q) => q.worst) }));
  }
}
// 'clear --r=11.5': let the street go on until no car stands so close before the lens (look critic's rule; nothing is taken away). Before freeze.js
if (cmd === 'clear') { const near = () => page.evaluate(`((r) => { const T = __T74, e = T.camera.matrixWorld.elements, p = T.camera.position; return T.sim.vehicles.filter((v) => { const q = v.pos ?? v.position ?? v, dx = q.x - p.x, dz = q.z - p.z; return Math.hypot(dx, dz) < (/bus|truck|van|walkin|ice_cream/.test(v.vclass ?? '') ? 1.8 * r : r) + 2.5 && -dx * e[8] - dz * e[10] > -2; }).length; })(${Number(opt.r ?? 11.5)})`) as Promise<number>; let k = 0; const until = Date.now() + 600_000; while (await near() && Date.now() < until) { await frames(2); k++; } console.log((await near()) ? 'STILL a car before the lens' : `clear after ${k} looks`); }
if (cmd === 'go') { await page.evaluate(`((x, y, z, yaw, pitch) => { const T = __T74, a = yaw * Math.PI / 180, px = x + Math.sin(a) * 8, pz = z + Math.cos(a) * 8; T.setCamera(x, y, z, yaw, pitch); T.player?.teleport?.(px, (T.surfaceAt(px, pz) ?? 0) + 0.05, pz, a); /* the player goes along, 8 m behind: the city is solid round him only */ })(${opt.cam})`); await frames(2); console.log('there'); } // --cam=x,y,z,yaw,pitch
if (cmd === 'eval') console.log(JSON.stringify(await page.evaluate(rest.filter((a) => !a.startsWith('--')).join(' '))));
if (cmd === 'state') console.log(JSON.stringify(await page.evaluate(`(() => { const T = __T74, L = T.lampShadows; return { backend: T.backend, frames: T.drawnFrames, mode: T.mode, worldIdle: T.world.idle, waiting: [...(T.builds?.queue ?? [])].length, gi: T.gi?.mix, clock: T.worldClock.minutes, maps: L && { ...L.stats, shown: L.slots.filter((s) => s.fade > 0).length }, faults: T.frameGuard?.total, gpuErrors: __wgpu.errors.slice(0, 2), failed: __wgpu.failed.slice(0, 2).map((f) => [f.label, f.message]), draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles }; })()`)));
if (cmd === 'shot') {
  const [w, h] = (opt.size ?? '960x540').split('x').map(Number); if (opt.js) await page.evaluate(opt.js); await page.setViewportSize({ width: w, height: h }); await page.waitForFunction(`__T74.renderer.domElement.width === ${w}`); await frames(Number(opt.frames ?? 3));
  await page.evaluate('(() => { const g = __T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await frames(1); fs.writeFileSync(opt.out, Buffer.from(await page.evaluate('__wgpu.readCanvas()') as string, 'base64')); if (!opt.stay) await page.setViewportSize({ width: 192, height: 108 }); console.log(opt.out);
}
await b.close(); process.exit(0);
