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
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';

type V3 = [number, number, number];
interface Person { arch: string; seed: number; at: [number, number]; yaw: number; hero?: string }
interface Spot { label: string; at: V3; to: V3; time: string; weather: 'clear' | 'overcast' | 'rain'; fov?: number; people?: Person[]; car?: { cls: string; variant: number; at: [number, number]; yaw: number }; room?: string; horse?: { at: [number, number]; yaw: number } }
/** at, to: world x, height above the drawn ground, z (rooms: above the street door's floor). */
export const SPOTS: Record<string, Spot> = {
  street_noon: { label: 'W 23rd St, looking west', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '13:00', weather: 'clear' },
  shops_noon: { label: 'shop fronts, W 23rd St', at: [-90, 1.65, -42], to: [-104, 2, -45.6], time: '13:00', weather: 'clear' },
  wall_close: { label: 'wall base and doorway, 186 Fifth Ave', at: [-42.5, 1.6, -20.6], to: [-46.5, 0.9, -16.3], time: '13:00', weather: 'clear' },
  ground_close: { label: 'sidewalk, curb and road at your feet', at: [-29, 1.65, -44], to: [-26.2, 0, -47], time: '13:00', weather: 'clear' },
  car_sun: { label: 'a parked car at 4 m, sun', at: [-14.6, 1.6, -24.6], to: [-18.8, 0.7, -20.6], time: '14:00', weather: 'clear', car: { cls: 'sedan', variant: 3, at: [-19.4, -20.4], yaw: 4 } },
  taxi_shade: { label: 'a taxi at 3 m in open shade, sidewalk beyond', at: [-58.5, 1.65, -20.6], to: [-63, 0.8, -23], time: '13:00', weather: 'clear', car: { cls: 'taxi', variant: 3, at: [-63.4, -23.2], yaw: 90 } },
  truck_golden: { label: 'a step van at 5 m, into the low sun', at: [-38, 1.65, -41.6], to: [-45, 1.5, -38.2], time: '19:15', weather: 'clear', car: { cls: 'step_van', variant: 5, at: [-45.6, -38.4], yaw: 90 } },
  props_close: { label: 'mailbox and newsstand, Broadway and 23rd', at: [19.6, 1.55, -23.2], to: [17.6, 0.8, -21.2], time: '13:00', weather: 'clear' },
  horse: { label: 'a horse at 3 m, Madison Square', at: [57, 1.65, -84], to: [54.6, 1.2, -86.6], time: '16:00', weather: 'clear', horse: { at: [54.4, -86.8], yaw: 60 } },
  face_sun: { label: 'a face in conversation, sun', at: [55.2, 1.62, -88.4], to: [56.1, 1.55, -89.1], time: '15:00', weather: 'clear', people: [{ arch: 'commuter', seed: 42, at: [56.1, -89.1], yaw: 12 }] },
  face_shade: { label: 'a face in conversation, open shade', at: [-60.2, 1.62, -19.4], to: [-61.3, 1.55, -19.1], time: '13:00', weather: 'clear', people: [{ arch: 'commuter', seed: 77, at: [-61.3, -19.1], yaw: 0 }] },
  pair: { label: 'two people at 3 m', at: [-29, 1.65, -62], to: [-27.4, 1.1, -65], time: '15:00', weather: 'clear', people: [{ arch: 'commuter', seed: 42, at: [-27.8, -65], yaw: 25 }, { arch: 'commuter', seed: 109, at: [-26.7, -65.1], yaw: -20 }] },
  crowd: { label: 'the crowd on the sidewalk, Fifth Ave', at: [-29.5, 1.65, -48], to: [-29, 1.4, -72], time: '17:30', weather: 'clear' },
  park_noon: { label: 'Madison Square Park under the trees', at: [62, 1.65, -92], to: [20, 4, -60], time: '13:00', weather: 'clear' },
  avenue_noon: { label: 'up Fifth, long distance', at: [-29, 1.65, -70], to: [-18, 13, -230], time: '11:00', weather: 'clear' },
  flatiron_golden: { label: 'the Flatiron, golden hour', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:15', weather: 'clear' },
  street_rain: { label: 'W 23rd St, rain', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '15:00', weather: 'rain' },
  rain_night: { label: 'W 23rd St, rain at night', at: [-90, 1.65, -42], to: [-60, 2.5, -30], time: '22:30', weather: 'rain' },
  dusk: { label: 'Fifth and 23rd at dusk', at: [28, 1.65, -60], to: [-30, 7, -30], time: '20:45', weather: 'clear' },
  shops_night: { label: 'shop fronts at night', at: [-90, 1.65, -42], to: [-104, 2, -45.6], time: '22:30', weather: 'clear' },
  park_night: { label: 'the park at night', at: [62, 1.65, -92], to: [20, 4, -60], time: '22:30', weather: 'clear' },
  diner_day: { label: 'a diner, 184 Fifth Ave, day', at: [-35, 1.65, 0.4], to: [-46, 1.1, 0.9], time: '13:00', weather: 'clear', room: 'diner' },
  bar_night: { label: 'a bar, W 23rd St, night', at: [-68.4, 1.65, -48.5], to: [-66.6, 1.1, -60], time: '22:30', weather: 'clear', room: 'bar' },
  herald_noon: { label: 'W 28th St near Sixth, outside the baked block', at: [-250, 1.65, -436.4], to: [-310, 4, -427], time: '13:00', weather: 'clear' },
};
/** Extra noon views for settling the light levels (not part of the 24): sunlit and shaded asphalt and sidewalk in one picture. --only names them (--only=none with --live: no pictures but the jobs'). */
const NOON = { time: '13:00', weather: 'clear' as const };
Object.assign(SPOTS, {
  cal_fifth: { label: 'Fifth Ave, looking south', at: [-29, 1.65, -100], to: [-20, 1, -60], ...NOON },
  cal_broadway: { label: 'Broadway, looking south from the square', at: [-0.5, 1.65, -89.5], to: [22, 1, -40], ...NOON },
  cal_w31: { label: 'W 31st St, side street outside the bake', at: [-120, 1.65, -672.6], to: [-160, 1, -665.5], ...NOON },
  // the minutes after sunset, sky still bright, road going dark
  // the sun going down, one view at four hours; then toward the sun and away from it
  eve_1820: { label: 'the Flatiron, 18:20', at: [28, 1.65, -60], to: [7, 18, 0], time: '18:20', weather: 'clear' },
  eve_1910: { label: 'the Flatiron, 19:10', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:10', weather: 'clear' },
  eve_1945: { label: 'the Flatiron, 19:45', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:45', weather: 'clear' },
  eve_2015: { label: 'the Flatiron, 20:15', at: [28, 1.65, -60], to: [7, 18, 0], time: '20:15', weather: 'clear' },
  eve_lit_1820: { label: 'the Flatiron from Fifth Ave, its sunlit side, 18:20', at: [-31, 1.65, -92], to: [2, 26, 0], time: '18:20', weather: 'clear' },
  eve_lit_1910: { label: 'the Flatiron from Fifth Ave, its sunlit side, 19:10', at: [-31, 1.65, -92], to: [2, 26, 0], time: '19:10', weather: 'clear' },
  eve_lit_1945: { label: 'the Flatiron from Fifth Ave, its sunlit side, 19:45', at: [-31, 1.65, -92], to: [2, 26, 0], time: '19:45', weather: 'clear' },
  eve_lit_2015: { label: 'the Flatiron from Fifth Ave, its sunlit side, 20:15', at: [-31, 1.65, -92], to: [2, 26, 0], time: '20:15', weather: 'clear' },
  // one clear afternoon in three places: what makes it look dusty
  dust_mcalpin: { label: 'Hotel McAlpin across Herald Square, 17:00', at: [-346, 1.65, -884], to: [-287, 34, -848], time: '17:00', weather: 'clear' },
  dust_mcalpin2: { label: 'Hotel McAlpin from W 34th St, 17:00', at: [-334, 1.65, -900], to: [-285, 34, -850], time: '17:00', weather: 'clear' },
  dust_flatiron: { label: 'the Flatiron from Fifth Ave, 17:00', at: [-31, 1.65, -92], to: [2, 26, 0], time: '17:00', weather: 'clear' },
  dust_23rd: { label: 'W 23rd St, looking west, 17:00', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '17:00', weather: 'clear' },
  eve_west: { label: 'W 23rd St into the low sun, 19:10', at: [-29, 1.65, -42.4], to: [-75, 3.4, -33], time: '19:10', weather: 'clear' },
  eve_east: { label: 'W 23rd St, away from the low sun, 19:10', at: [-75, 1.65, -42.4], to: [-20, 5, -36], time: '19:10', weather: 'clear' },
  dusk_fifth: { label: 'Fifth Ave, looking south, 20:28', at: [-29, 1.65, -100], to: [-20, 1, -60], time: '20:28', weather: 'clear' },
  dusk_23rd: { label: 'W 23rd St, looking west, 20:44', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '20:44', weather: 'clear' },
  // two leads side by side: deep and light skin in one light
  skin_shade: { label: 'Delphine and Nick in open shade', at: [-60.2, 1.62, -19.6], to: [-61.9, 1.45, -19.1], ...NOON, people: [{ arch: 'commuter', hero: 'char.delphine_moore', seed: 1, at: [-61.75, -19.5], yaw: -8 }, { arch: 'commuter', hero: 'char.nick_varelas', seed: 1, at: [-61.55, -18.85], yaw: 8 }] },
  skin_sun: { label: 'Delphine and Nick in the sun', at: [-60.2, 1.62, -42.6], to: [-61.9, 1.45, -42.1], ...NOON, people: [{ arch: 'commuter', hero: 'char.delphine_moore', seed: 1, at: [-61.75, -42.5], yaw: -8 }, { arch: 'commuter', hero: 'char.nick_varelas', seed: 1, at: [-61.55, -41.85], yaw: 8 }] },
  oc_shops: { label: 'shop fronts under full cloud, 9:30', at: [-90, 1.65, -42], to: [-104, 1.6, -45.6], time: '09:30', weather: 'overcast' },
  oc_street: { label: 'W 23rd under full cloud, 9:30', at: [-29, 1.65, -42], to: [-75, 2, -41], time: '09:30', weather: 'overcast' },
  jam_night: { label: 'Fifth and W 23rd, traffic at night', at: [-14.6, 1.65, -24.6], to: [-60, 0.6, -31], time: '22:30', weather: 'clear' },
  jam_dusk: { label: 'Fifth and W 23rd, traffic at dusk', at: [-14.6, 1.65, -24.6], to: [-60, 0.6, -31], time: '20:45', weather: 'clear' },
  // views for the best frames of a build: nothing placed by this script, only what the game itself shows
  best_golden: { label: 'W 23rd St into the low sun', at: [-29, 1.65, -42.4], to: [-75, 3.4, -33], time: '19:15', weather: 'clear' },
  best_flatiron: { label: 'the Flatiron from the square, morning', at: [6, 1.65, -84], to: [6, 13, -2], time: '10:00', weather: 'clear' },
  best_park: { label: 'Madison Square under the planes, afternoon', at: [62, 1.65, -92], to: [22, 4.5, -58], time: '16:30', weather: 'clear' },
  best_rain: { label: 'W 23rd St in the rain', at: [-57, 1.65, -20.8], to: [-110, 4.5, -31], time: '15:00', weather: 'rain' },
  best_rain_night: { label: 'W 23rd St, rain at night', at: [-92, 1.65, -42.2], to: [-60, 3, -29], time: '22:30', weather: 'rain' },
  best_dusk: { label: 'Fifth and 23rd at dusk, wet', at: [28, 1.65, -60], to: [6, 13, 0], time: '20:45', weather: 'rain' },
  best_shops_night: { label: 'neon on W 23rd St', at: [-88, 1.65, -41.8], to: [-108, 2.6, -45], time: '22:00', weather: 'clear' },
});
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
  return (await w('!__T74.atmosphere.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01'))
    && (await w('!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? (__T74.gi.mix === 1 && !__T74.gi.busy)) === true)'))
    && (await w(`((o) => o === (__T74.worldClock.weather === 'clear' ? 0 : 1))(__T74.atmosphere.overcast)`));
};
/** the eye opens over some three seconds, far more frames than are drawn here: take it where it wants to go, or an evening picture keeps half of noon's (vegetation, 225538de) */
const adapt = async () => { for (let i = 0; i < 2; i++) { await page.evaluate('(() => { const g = __T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await frames(1); } };
/** clock, weather, camera, and the spot's own car and people (built once, moved; away under the street when not wanted) */
const place = (n: string) => page.evaluate(async (S) => {
  const T = (window as any).__T74, W = window as any, C = (W.__look ??= { people: {}, cars: {} }), [h, m] = S.time.split(':').map(Number);
  // no story scenes: the opening one starts by itself in a long run and flies the camera round the Flatiron
  if (T.ui && !W.__noScenes) { W.__noScenes = true; T.ui.playCutscene = async (_id: string, o: any = {}) => { o.onEnd?.(true); return true; }; }
  if (T.screen === 'cutscene') T.ui.cinema.stop(true);
  T.worldClock.weather = S.weather; if (T.setTime) T.setTime(S.time); else T.worldClock.minutes = h * 60 + m;
  // rain eases in and streets soak for 90 s of real time: go straight to where this weather ends up, or two runs differ
  T.weather.rain = S.weather === 'rain' ? T.weather.intensity : 0; T.weather.wet = S.weather === 'rain' ? Math.min(1, T.weather.rain * 2.5) : 0;
  const g = (x: number, z: number) => T.surfaceAt(x, z) ?? 0;
  let y0 = g(S.at[0], S.at[2]);
  if (S.room) { let best = 1e9; for (const x of T.interiors.allUnits()) { const u = x.u ?? x; const d = Math.hypot(u.ox + u.ux * u.door.t - S.at[0], u.oz + u.uz * u.door.t - S.at[2]); if (u.kind === S.room && d < best) { best = d; y0 = u.y; C.unit = u.id; } } await Promise.race([T.interiors.ensure(C.unit), new Promise((r) => setTimeout(r, 60000))]); }
  const y1 = S.room ? y0 : S.at[1] < 0 ? y0 : g(S.to[0], S.to[2]), dx = S.to[0] - S.at[0], dz = S.to[2] - S.at[2], dy = y1 + S.to[1] - y0 - S.at[1];
  const dist = Math.hypot(dx, dz), pitch = Math.atan2(dy, dist) * 180 / Math.PI, yaw = Math.atan2(-dx, -dz) * 180 / Math.PI;
  T.setCamera(S.at[0], y0 + S.at[1], S.at[2], yaw, pitch); if (T.contact) T.contact.staged = [];
  for (const c of Object.values(C.cars) as any[]) c.object.position.y = -50;
  for (const b of Object.values(C.people) as any[]) b.object.position.y = -50;
  if (S.car) {
    const k = `${S.car.cls}${S.car.variant}`; let c = C.cars[k];
    if (!c) { c = C.cars[k] = T.createStaticCar(T.scene, S.car.cls === 'taxi' ? 'bancroft_cab' : S.car.cls === 'step_van' ? 'walkin' : 'bancroft', { x: 0, y: 0, z: 0, yaw: 0 }, { onGround: true, quality: T.quality, variant: S.car.variant }); c.__up = c.object.position.y; }
    const y = g(S.car.at[0], S.car.at[1]); c.object.position.set(S.car.at[0], y + c.__up, S.car.at[1]); c.object.rotation.y = S.car.yaw * Math.PI / 180;
    T.contact?.staged.push({ x: S.car.at[0], y, z: S.car.at[1], yaw: c.object.rotation.y, vclass: S.car.cls });
  }
  // a horse the way the sim would show one: through its own list of animals
  if (!C.herd && T.sim) { C.herd = []; let p = T.sim; while (p && !Object.getOwnPropertyDescriptor(p, 'wildlife')) p = Object.getPrototypeOf(p); const d = p && Object.getOwnPropertyDescriptor(p, 'wildlife'); if (d) Object.defineProperty(T.sim, 'wildlife', { configurable: true, get() { return [...(d.get ? d.get.call(this) : d.value), ...C.herd]; } }); }
  if (C.herd) C.herd.length = 0; if (S.horse) C.herd?.push({ id: 990001, species: 'horse', x: S.horse.at[0], y: g(S.horse.at[0], S.horse.at[1]), z: S.horse.at[1], yaw: S.horse.yaw * Math.PI / 180, speed: 0, state: 'stand', variant: 3 });
  for (const p of S.people ?? []) { const k = p.hero ?? `${p.arch}${p.seed}`, b = (C.people[k] ??= await T.chars.spawnAsync(T.scene, p.hero ? { seed: p.seed, hero: p.hero } : { seed: p.seed, archetype: p.arch, lod: 'near' })), y = g(p.at[0], p.at[1]);
    const face = Math.atan2(S.at[0] - p.at[0], S.at[2] - p.at[1]) + p.yaw * Math.PI / 180; if (b.loco) b.loco.heading = face; /* else it turns back while it settles */ b.setGround(() => ({ y })); b.teleport(p.at[0], y, p.at[1], face); for (let i = 0; i < 20; i++) b.update(0.05); T.contact?.staged.push({ x: p.at[0], y, z: p.at[1] }); }
  return { y0, yaw, pitch, unit: S.room ? C.unit : null };
}, SPOTS[n]);
let failed = 0;
const shoot = async (list: string[], tag = '') => { for (const n of list) try {
  const t = Date.now(), at = await place(n); await frames(8); const ok = await settle(150_000);
  await page.setViewportSize({ width: W, height: H }); await page.waitForFunction('__T74.renderer.domElement.width > 192'); await frames(4); const ok2 = await settle(60_000);
  // the clock's eye adaptation and Ultra's temporal filter need some frames
  await adapt(); await frames(TIER === 'ultra' ? 10 : 2);
  // the game may take its camera back (a story scene, a new game): never save a picture from somewhere else
  const here = () => page.evaluate(([x, z]) => { const T = (window as any).__T74, c = T.camera.position; return T.mode === 'photo' && Math.hypot(c.x - x, c.z - z) < 0.3; }, [SPOTS[n].at[0], SPOTS[n].at[2]]);
  if (!(await here())) { say(`${n}${tag}: the game had moved the camera; placed again`); await place(n); await frames(6); await settle(60_000); if (!(await here())) throw new Error('the camera does not stay at the spot'); }
  const f = path.join(OUT, `${n}${tag}.png`);
  if (GPU) fs.writeFileSync(f, Buffer.from(await page.evaluate('__wgpu.readCanvas()') as string, 'base64')); else await page.screenshot({ path: f, timeout: 240_000 });
  const info = await page.evaluate(() => { const T = (window as any).__T74, r = T.renderer.info; return { clock: T.worldClock.minutes, weather: T.worldClock.weather, rain: T.weather.rain, wet: T.weather.wet, sun: T.atmosphere.state?.sunElevation ?? null, exposure: T.renderer.toneMappingExposure, gi: T.gi ? { mix: T.gi.mix } : null, draws: r.render.drawCalls, tris: r.render.triangles, frameErrors: T.frameGuard?.total ?? 0 }; });
  const gpu = GPU ? await page.evaluate('({ errors: __wgpu.errorCount, refused: __wgpu.failed.length, lost: __wgpu.lost.length })') : null;
  await page.setViewportSize(SMALL); const bad = log.filter((l) => !/404|deprecat|GPU stall|ReadPixels/i.test(l)); log = [];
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
  const s = SPOTS[names[0] ?? 'street_noon'], q = new URLSearchParams({ quality: TIER, look: 'hdr', gi: '1', clouds: 'clear' /* a cloud's shadow drifts with real time */, fresh: '1', title: '0', hud: '0', minimap: '0', sound: '0', seed: '1974', autoq: '0', adaptive: '0', warm: '0', timescale: '0', time: s.time, weather: s.weather, cam: `${s.at[0]},2,${s.at[2]},0,0`, ...(GPU ? {} : { webgl: '1' }), ...(TIER === 'ultra' && !GPU ? { ultrapost: '1' } : {}), ...Object.fromEntries(new URLSearchParams(opt.q ?? '')) });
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
