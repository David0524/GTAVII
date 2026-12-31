/**
 * The look critic's 24 camera spots: places a player really stands, at eye height, always the same, so every integration
 * build gives the same pictures (docs/look/CRITIQUE.md). Always the HDR look with baked light on.
 *
 *   npx vite build --outDir <dist> && npx tsx tools/look/spots.ts --dist=<dist> --out=<dir> [--only=a,b] [--part=1/2]
 *        [--tier=high] [--gpu] [--size=1280x720] [--q=extra&params] [--live=<file>]
 *
 * --gpu: WebGPU on SwiftShader with tools/integration/wgpuProbe.js, every frame waits for earlier GPU work. Default WebGL2.
 * --part=k/n: every n-th state, to run parts side by side. --live: stay open; each JSON line added to the file is a job
 * {eval?, only?, tag?}, {"quit":1} ends it: a level or a shader uniform is tried in seconds.
 * A spot that never settles is recorded as settled: false. Nothing here says anything about a graphics card's frame rate.
 */
import { holdStill, letGo } from './holdStill';
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

import { SPOTS } from './spotList';
const EXTRA = new Set(['cal_fifth', 'cal_broadway', 'cal_w31', 'dusk_fifth', 'dusk_23rd', 'skin_shade', 'skin_sun', ...Object.keys(SPOTS).filter((n) => /^(best|eve|dust|oc|jam)_/.test(n))]);
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out), TIER = opt.tier ?? 'high', GPU = !!opt.gpu; let [W, H] = (opt.size ?? '1280x720').split('x').map(Number);
const [pk, pn] = (opt.part ?? '1/1').split('/').map(Number);
// spots of one hour and weather together: the sky and the light change least often
const stateOf = (n: string) => `${SPOTS[n].time} ${SPOTS[n].weather}`;
const byState = new Map<string, string[]>(); for (const n of opt.only ? opt.only.split(',') : Object.keys(SPOTS).filter((n) => !EXTRA.has(n))) { if (n === 'none') continue; if (!SPOTS[n]) throw new Error(`no spot ${n}`); const k = stateOf(n); byState.set(k, [...(byState.get(k) ?? []), n]); }
const load = Array.from({ length: pn }, () => [] as string[]); for (const g of [...byState.values()].sort((a, b) => b.length - a.length)) load.reduce((a, b) => (b.length < a.length ? b : a)).push(...g);
const names = load[pk - 1];
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s] ${m}`);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: GPU
  ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const SMALL = { width: 192, height: 108 }, page = await browser.newPage({ viewport: SMALL, deviceScaleFactor: 1 });
page.setDefaultTimeout(400_000);
let log: string[] = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
page.on('pageerror', (e) => log.push(`PAGEERROR ${e.message.slice(0, 400)}`));
await page.addInitScript('globalThis.__name = (f) => f;');
if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, '../integration/wgpuProbe.js') });
const frames = async (n: number) => { const k = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
const settle = async (ms: number) => {
  let ok = false; void page.evaluate('__T74.whenIdle()').then(() => { ok = true; }, () => undefined);
  for (const end = Date.now() + ms; !ok && Date.now() < end;) await page.waitForTimeout(300);
  if (!ok) return false;
  const w = async (js: string) => page.waitForFunction(js, undefined, { polling: 200, timeout: ms }).then(() => true, () => false);
  /* whenIdle does not know of old houses that still stand in front of new ones (seen beside the Hotel Chelsea after a jump, 2026-12-30) */
  if (!(await w('!__T74.world?.shellsNear || !__T74.world.shellsNear(__T74.camera.position.x, __T74.camera.position.z, 300).length'))) return false;
  return (await w('!__T74.atmosphere.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01'))
    && (await w('!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? (__T74.gi.mix === 1 && !__T74.gi.busy)) === true)'))
    && (await w(`((o) => o === (__T74.worldClock.weather === 'clear' ? 0 : 1))(__T74.atmosphere.overcast)`));
};
/** the eye opens over some three seconds, far more frames than are drawn here: take it where it wants to go, or an evening picture keeps half of noon's (vegetation, 225538de) */
/** the game puts vendors' carts out only while the player walks (one a call); a picture needs them too, or their sellers bend over nothing (crowd, 2026-12-30) */
const carts = () => page.evaluate('(() => { const T = __T74, c = T.camera.position; if (!T.carts) return; for (let i = 0; i < 24; i++) T.carts.sync({ x: c.x, z: c.z }); T.carts.update(0.001); })()');
const adapt = async () => { await carts(); for (let i = 0; i < 2; i++) { await page.evaluate('(() => { const g = __T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await frames(1); } };
/** clock, weather, camera, and the spot's own car and people (built once, moved; away under the street when not wanted) */
const place = (n: string) => page.evaluate(async (S) => {
  const T = (window as any).__T74, W = window as any, C = (W.__look ??= { people: {}, cars: {} }), [h, m] = S.time.split(':').map(Number);
  // no story scenes: the opening one starts by itself in a long run and flies the camera round the Flatiron
  if (T.ui && !W.__noScenes) { W.__noScenes = true; T.ui.playCutscene = async (_id: string, o: any = {}) => { o.onEnd?.(true); return true; }; }
  if (T.screen === 'cutscene') T.ui.cinema.stop(true);
  W.__day ??= T.worldClock.date; T.worldClock.date = S.date ?? W.__day;
  T.worldClock.weather = S.weather; if (T.setTime) T.setTime(S.time); else T.worldClock.minutes = h * 60 + m;
  // rain eases in and streets soak for 90 s of real time: go straight to where this weather ends up, or two runs differ
  T.weather.rain = S.weather === 'rain' ? T.weather.intensity : 0; T.weather.wet = S.weather === 'rain' ? Math.min(1, T.weather.rain * 2.5) : 0; if ('pinWet' in T.weather) T.weather.pinWet = S.wet ?? null; if (S.wet !== undefined) T.weather.wet = S.wet;
  const g = (x: number, z: number) => T.surfaceAt(x, z) ?? 0;
  let y0 = g(S.at[0], S.at[2]);
  if (S.room) { let best = 1e9; for (const x of T.interiors.allUnits()) { const u = x.u ?? x; const d = Math.hypot(u.ox + u.ux * u.door.t - S.at[0], u.oz + u.uz * u.door.t - S.at[2]); if (u.kind === S.room && d < best) { best = d; y0 = u.y; C.unit = u.id; } } await Promise.race([T.interiors.ensure(C.unit), new Promise((r) => setTimeout(r, 60000))]); }
  const y1 = S.room ? y0 : S.at[1] < 0 ? y0 : g(S.to[0], S.to[2]), dx = S.to[0] - S.at[0], dz = S.to[2] - S.at[2], dy = y1 + S.to[1] - y0 - S.at[1];
  const dist = Math.hypot(dx, dz), pitch = Math.atan2(dy, dist) * 180 / Math.PI, yaw = Math.atan2(-dx, -dz) * 180 / Math.PI;
  T.setCamera(S.at[0], y0 + S.at[1], S.at[2], yaw, pitch); if (T.contact) T.contact.staged = [];
  // houses are solid only within 320 m of the player, and the eye by day asks them what lies in the sun: he goes along, 8 m behind the lens (baked light, 2026-12-30)
  if (!S.room && T.player?.teleport) { const px = S.at[0] - dx / dist * 8, pz = S.at[2] - dz / dist * 8; T.player.teleport(px, g(px, pz) + 0.05, pz, yaw * Math.PI / 180); }
  for (const c of Object.values(C.cars) as any[]) c.object.position.y = -50;
  for (const b of Object.values(C.people) as any[]) b.object.position.y = -50;
  // reference views: the sim's own people and moving cars near the lens are left out, through the lists the drawing reads
  C.empty = null; C.wish = S.empty ? [S.at[0], S.at[2], S.empty] : null; // switched on only while the street is held still: the sim itself must find its full lists
  if (T.sim && !C.lists) { C.lists = true; for (const key of ['peds', 'vehicles']) { let p = T.sim, d: any; while (p && !(d = Object.getOwnPropertyDescriptor(p, key))) p = Object.getPrototypeOf(p); if (!d) continue; const own = p === T.sim && 'value' in d ? d.value : undefined;
    Object.defineProperty(T.sim, key, { configurable: true, get() { const all = d.get ? d.get.call(this) : own ?? d.value, E = C.empty; return E ? all.filter((v: any) => { const q = v.pos ?? v.position ?? v; return Math.hypot((q.x ?? v.x) - E[0], (q.z ?? v.z) - E[1]) > E[2]; }) : all; }, set(v) { if (d.set) d.set.call(this, v); } }); } }
  if (S.car) {
    const k = `${S.car.cls}${S.car.variant}`; let c = C.cars[k];
    if (!c) { c = C.cars[k] = T.createStaticCar(T.scene, S.car.cls === 'taxi' ? 'bancroft_cab' : S.car.cls === 'step_van' ? 'walkin' : 'bancroft', { x: 0, y: 0, z: 0, yaw: 0 }, { onGround: true, quality: T.quality, merged: true, share: true, variant: S.car.variant, closeUp: true /* the finer mesh the game draws within 9 m (vehicles, 2026-12-31) */ }); c.__up = c.object.position.y; }
    const y = g(S.car.at[0], S.car.at[1]); c.object.position.set(S.car.at[0], y + c.__up, S.car.at[1]); c.object.rotation.y = S.car.yaw * Math.PI / 180;
    T.contact?.staged.push({ x: S.car.at[0], y, z: S.car.at[1], yaw: c.object.rotation.y, vclass: S.car.cls });
  }
  // a horse the way the sim would show one: through its own list of animals
  if (!C.herd && T.sim) { C.herd = []; let p = T.sim; while (p && !Object.getOwnPropertyDescriptor(p, 'wildlife')) p = Object.getPrototypeOf(p); const d = p && Object.getOwnPropertyDescriptor(p, 'wildlife'); if (d) Object.defineProperty(T.sim, 'wildlife', { configurable: true, get() { return [...(d.get ? d.get.call(this) : d.value), ...C.herd]; } }); }
  if (C.herd) C.herd.length = 0; if (S.horse) C.herd?.push({ id: 990001, species: 'horse', x: S.horse.at[0], y: g(S.horse.at[0], S.horse.at[1]), z: S.horse.at[1], yaw: S.horse.yaw * Math.PI / 180, speed: 0, state: 'stand', variant: 3 });
  for (const p of S.people ?? []) { const k = p.hero ?? `${p.arch}${p.seed}`, b = (C.people[k] ??= await T.chars.spawnAsync(T.scene, p.hero ? { seed: p.seed, hero: p.hero } : { seed: p.seed, archetype: p.arch, lod: 'near' })), y = g(p.at[0], p.at[1]);
    const face = Math.atan2(S.at[0] - p.at[0], S.at[2] - p.at[1]) + p.yaw * Math.PI / 180; if (b.loco) b.loco.heading = face; /* else it turns back while it settles */ b.setGround(() => ({ y })); b.teleport(p.at[0], y, p.at[1], face); delete b.update; if (p.walk && b.setLocomotion) b.setLocomotion({ velocity: [Math.sin(face) * 1.35, 0, Math.cos(face) * 1.35], grounded: true, heading: face, mode: 'walk' }); for (let i = 0; i < (p.walk ? p.walk * 20 : 20); i++) b.update(0.05); if (p.walk) { b.teleport(p.at[0], y, p.at[1], face); b.update(1e-4); b.update = () => {}; /* the step is held: the same in every picture */ } T.contact?.staged.push({ x: p.at[0], y, z: p.at[1] }); }
  return { y0, yaw, pitch, unit: S.room ? C.unit : null };
}, SPOTS[n]);
let failed = 0;
const shoot = async (list: string[], tag = '') => { for (const n of list) try {
  await letGo(page); // (a picture that failed may have left the street frozen)
  const t = Date.now(), at = await place(n); await frames(8); const ok = await settle(150_000); await frames(60); /* near parked cars get their detailed form over some 60 frames */ await carts();
  await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(4); const ok2 = await settle(60_000);
  // the clock's eye adaptation and Ultra's temporal filter need some frames
  await adapt(); await frames(TIER === 'ultra' ? 10 : 2);
  // the game may take its camera back (a story scene, a new game): never save a picture from somewhere else
  const here = () => page.evaluate(([x, z]) => { const T = (window as any).__T74, c = T.camera.position; return T.mode === 'photo' && Math.hypot(c.x - x, c.z - z) < 0.3; }, [SPOTS[n].at[0], SPOTS[n].at[2]]);
  if (!(await here())) { say(`${n}${tag}: the game had moved the camera; placed again`); await place(n); await frames(6); await settle(60_000); if (!(await here())) throw new Error('the camera does not stay at the spot'); }
  // a spot may ask for no car within so many meters in front of the eye: wait for such a moment (small and quick), nothing is taken away
  const R = SPOTS[n].clear, A = SPOTS[n].alone ?? 0;
  if (R) {
    const near = () => page.evaluate(([r, a]) => { const T = (window as any).__T74, c = T.camera, e = c.matrixWorld.elements, p = c.position; if (!T.sim?.vehicles?.length) throw new Error('no list of cars to look at'); return T.sim.vehicles.filter((v: any) => { const q = v.pos ?? v.position ?? v, dx = q.x - p.x, dz = q.z - p.z; return Math.hypot(dx, dz) < (/bus|truck|van|walkin|ice_cream/.test(v.vclass ?? '') ? 1.8 * r : r) /* a truck fills the picture from farther off */ + 2.5 && -dx * e[8] - dz * e[10] > -2; }).length + (a ? T.sim.peds.filter((v: any) => { const dx = v.x - p.x, dz = v.z - p.z, f = -dx * e[8] - dz * e[10], s = Math.abs(dx * e[0] + dz * e[2]); return f > 0 && f < a && s < f * 1.05 + 0.6; }).length : 0) as number; }, [R, A]);
    let free = false; for (let k = 0; k < 6 && !free; k++) {
      await page.setViewportSize(SMALL); for (let i = 0; i < 400 && (await near()); i++) await frames(3);
      await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(3); free = !(await near()) && await here();
    }
    say(`${n}${tag}: ${free ? `no car within ${R} m${A ? `, nobody within ${A} m` : ''}` : `STILL a car within ${R} m${A ? ` or somebody within ${A} m` : ''}`}`);
  }
  // cars within 15 m and people within 13 m get their detailed form over some 60 frames; the first pictures were taken before that (simple cars with a faceless driver named first by
  // three of three blind helpers, 2026-12-31): hold the street still and let the detail come
  await page.setViewportSize(SMALL); { const h = await holdStill(page); say(`${n}${tag}: held still ${h.frames} frames${h.ready ? '' : ', NOT READY'}`); }
  if (SPOTS[n].empty) { await page.evaluate(() => { const C = (window as any).__look; if (C) C.empty = C.wish; }); await frames(12); }
  await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(4);
  const f = path.join(OUT, `${n}${tag}.png`);
  if (GPU) fs.writeFileSync(f, Buffer.from(await page.evaluate('__wgpu.readCanvas()') as string, 'base64')); else await page.screenshot({ path: f, timeout: 240_000 });
  const info = await page.evaluate(() => { const T = (window as any).__T74, r = T.renderer.info; return { clock: T.worldClock.minutes, weather: T.worldClock.weather, rain: T.weather.rain, wet: T.weather.wet, sun: T.atmosphere.state?.sunElevation ?? null, exposure: T.renderer.toneMappingExposure, gi: T.gi ? { mix: T.gi.mix } : null, draws: r.render.drawCalls, tris: r.render.triangles, frameErrors: T.frameGuard?.total ?? 0 }; });
  const gpu = GPU ? await page.evaluate('({ errors: __wgpu.errorCount, refused: __wgpu.failed.length, lost: __wgpu.lost.length })') : null;
  if (SPOTS[n].empty) await page.evaluate(() => { const C = (window as any).__look; if (C) C.empty = null; });
  await letGo(page); await page.setViewportSize(SMALL); const bad = log.filter((l) => !/404|deprecat|GPU stall|ReadPixels/i.test(l)); log = [];
  fs.writeFileSync(f.replace('.png', '.json'), JSON.stringify({ name: n, label: SPOTS[n].label, tier: TIER, backend: GPU ? 'webgpu' : 'webgl2', settled: ok && ok2, at, ...info, gpu, log: bad.slice(0, 12) }, null, 1));
  say(`${n}${tag}${ok && ok2 ? '' : ' NOT SETTLED'} ${((Date.now() - t) / 1000).toFixed(0)} s, ${info.draws} draws, ${(info.tris / 1e6).toFixed(2)}M tris${gpu ? ` gpu ${JSON.stringify(gpu)}` : ''}${bad.length ? ` | ${bad[0].slice(0, 160)}` : ''}`);
} catch (e) { failed = 1; say(`${n} FAILED ${(e as Error).message.slice(0, 300)}`); } };
/** one frozen view, several settings: place and settle once, then a picture after each switch (name -> script to run) */
const at = (n: string) => page.evaluate(([x, z]) => { const T = (window as any).__T74, c = T.camera.position; return T.mode === 'photo' && Math.hypot(c.x - x, c.z - z) < 0.3; }, [SPOTS[n].at[0], SPOTS[n].at[2]]);
const snap = async (n: string, tags: Record<string, string>) => {
  await place(n); await frames(8); await settle(150_000); await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(3); await settle(60_000); await adapt();
  for (const [tag, js] of Object.entries(tags)) { await page.evaluate(js); let held = false; for (let i = 0; i < 4 && !held; i++) { if (!(await at(n))) await place(n); await frames(3); held = await at(n); } if (!held) { say(`${n}.${tag} SKIPPED: something (${await page.evaluate('__T74.mode + " " + __T74.screen')}) keeps the camera`); continue; } await page.screenshot({ path: path.join(OUT, `${n}.${tag}.png`) }); say(`${n}.${tag}`); }
  await page.setViewportSize(SMALL);
};
try {
  const s = SPOTS[names[0] ?? 'street_noon'], q = new URLSearchParams({ quality: TIER, look: 'hdr', gi: '1', clouds: 'clear' /* a cloud's shadow drifts with real time */, fresh: '1', title: '0', hud: '0', minimap: '0', sound: '0', seed: '1974', autoq: '0', adaptive: '0', warm: '0', parkedlod0: '1' /* else software WebGL keeps every parked car in its simple form (vehicles, 2026-12-31) */, timescale: '0', time: s.time, weather: s.weather, cam: `${s.at[0]},2,${s.at[2]},0,0`, ...(GPU ? {} : { webgl: '1' }), ...(TIER === 'ultra' && !GPU ? { ultrapost: '1' } : {}), ...Object.fromEntries(new URLSearchParams(opt.q ?? '')) });
  await page.goto(`http://localhost:${(srv.address() as { port: number }).port}/?${q}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
  await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await page.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
  say(`up ${await page.evaluate('JSON.stringify([__T74.backend, __T74.quality])')}: ${names.join(' ')}`);
  await settle(300_000); await page.waitForTimeout(6000); // people and cars are built after the city
  await shoot(names);
  if (opt.live) for (let done = 0; ;) {
    const jobs = fs.existsSync(opt.live) ? fs.readFileSync(opt.live, 'utf8').split('\n').filter(Boolean) : [];
    if (done >= jobs.length) { await new Promise((r) => setTimeout(r, 300)); continue; }
    const j = JSON.parse(jobs[done++]); if (j.quit) break; if (j.size) [W, H] = j.size.split('x').map(Number); if (j.spots) Object.assign(SPOTS, j.spots);
    try { if (j.eval) say(`eval: ${JSON.stringify(await page.evaluate(j.eval))}`); if (j.only) await shoot(j.only, j.tag ?? ''); if (j.snap) await snap(j.snap, j.tags); } catch (e) { say(`job failed: ${String(e).slice(0, 300)}`); }
    say(`job ${done} done`);
  }
} catch (e) { failed = 1; say(`FAILED ${(e as Error).message.slice(0, 600)}`); for (const l of log.slice(0, 10)) say(`  ${l}`); }
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15_000))]); srv.close(); srv.closeAllConnections();
process.exit(failed);
