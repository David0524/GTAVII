/**
 * Baked-light boards: the same cameras with the bake off (?gi=0, today's lighting) and on, in the real game on a built dist.
 *   npx vite build && npx tsx tools/gi/board.ts [--shots prow_plaza,well] [--times 15:00] [--weather clear,overcast]
 *        [--quality high] [--gi 0,1] [--webgpu] [--name board] [--extra "k=v&k=v"]
 *        [--set corner@15:00:clear,wide@19:00:clear]  exact pictures instead of every shot × time × weather
 * A --gi entry can carry its own parameters: --gi "0,1,1;sun=1.7". Variants run one after another.
 * One page per gi setting; the camera, clock and weather move inside it. Neutral grade (?look=hdr), no crowd
 * or traffic (sim=0), so the two rows differ by the lighting alone. Writes shots/gi/<name>.jpg and .json (draws, passes,
 * main-thread CPU a frame, texture and buffer memory). SwiftShader: no number here is a GPU time.
 * --stage: the shots edge, edge_low and park get a parked car and two people standing on the shadow line.
 * --live <file>: boot once (gi=1) and stay; every JSON line added to the file is a job {eval?, shots?, times?, weather?, name}
 * run in the open page, so a level or a new bake is seen in seconds. {"quit":1} ends it.
 */
import { chromium, type Page } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2), arg = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; }, has = (k: string) => argv.includes(`--${k}`);
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'shots/gi'), PORT = Number(arg('port', String(4800 + (process.pid % 800))));
/** from, to: world x, height above the ground, z */
const SHOTS: Record<string, { label: string; from: number[]; to: number[] }> = {
  prow_plaza: { label: 'prow plaza', from: [-14, 1.6, -27], to: [-6, 1.2, -16] },
  well: { label: '23rd St subway well', from: [36.6, 1.75, -43.0], to: [40.6, -1.3, -43.7] },
  awnings: { label: 'awning row, W 23rd St', from: [-62.5, 1.6, -19.4], to: [-80, 2.4, -17] },
  shopfronts: { label: '200 Fifth shopfronts, 23rd St', from: [-93, 1.65, -39.6], to: [-103.5, 1.6, -45.2] },
  doorway: { label: 'doorway, 186 Fifth Ave', from: [-28.4, 1.6, -14.6], to: [-33, 1.4, -11.2] },
  wall_base: { label: 'wall base, 186 Fifth Ave', from: [-44, 1.3, -20.2], to: [-47, 0.1, -16.4] },
  corner: { label: 'facade corner, 5th & 23rd', from: [-28.2, 1.6, -20.6], to: [-32.7, 3.2, -16.3] },
  wide: { label: 'Flatiron from 23rd St', from: [9, 1.7, -52], to: [3, 20, 0] },
  canyon: { label: 'W 23rd St, looking west', from: [-30, 1.7, -30], to: [-110, 9, -27] },
  crossing: { label: '23rd St at Fifth, looking east with the low sun behind', from: [-52, 1.7, -33], to: [40, 9, -29] },
  sunset: { label: 'W 23rd St into the sunset', from: [-16, 1.7, -31], to: [-90, 12, -31] },
  park: { label: 'Madison Square Park, under the trees', from: [62, 1.65, -92], to: [30, 4, -62] },
  broadway: { label: 'Broadway & 23rd, looking east', from: [20, 1.7, -24], to: [70, 6, -34] },
};
/** board 3: a parked car and two people right on the line between sun and shade (lines found with rays in the running game).
 *  The noon line runs across Fifth Ave south of 23rd, the 19:45 one along 23rd St. yaw in degrees. */
const STAGE: Record<string, { car?: [string, number, number, number]; people: [string, number, number, number, number][] }> = {
  edge: { car: ['bancroft', -19.8, -21.2, 4], people: [['commuter', 42, -15.9, -20.9, 150], ['commuter', 77, -14.7, -21.0, 215]] },
  edge_low: { car: ['bancroft', -32.5, -29.3, 90], people: [['commuter', 42, -38.2, -29.2, 240], ['commuter', 77, -37.2, -28.7, 300]] },
  lamps: { people: [['commuter', 42, -74.6, -27.2, 90], ['commuter', 77, -87, -31, 90]] },
  park: { people: [['commuter', 42, 57.6, -87.2, 130], ['commuter', 77, 56.3, -87.6, 60]] },
};
Object.assign(SHOTS, {
  // integration's six spots (tools/integration/six.ts on claude/integration-74), so boards compare
  h_eye: { label: 'W 34th St by the McAlpin, nothing baked here', from: [-285, 1.7, -907], to: [-340, 9, -907] },
  e_jam: { label: 'Fifth and W 23rd', from: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31] },
  e_best: { label: 'the Flatiron from the square', from: [6, 1.65, -84], to: [6, 13, -2] },
  m_island: { label: 'the Hotel McAlpin across Herald Square', from: [-346, 1.65, -884], to: [-287, 26, -848] },
  m_door: { label: 'the Hotel McAlpin, W 34th entrance', from: [-261, 1.6, -906], to: [-275, 4.2, -893] },
  f_lead: { label: 'Fifth and W 23rd, looking west', from: [-13, 1.7, -30], to: [-60, 4, -27] },
  f_sign: { label: 'the lit sign band at Fifth and W 23rd', from: [-24, 1.6, -26], to: [-36, 3, -17] },
  s_23rd: { label: 'W 23rd St, looking west', from: [-22, 1.7, -33], to: [-60, 5, -30] },
  s_shops: { label: 'shopfronts, 200 Fifth', from: [-90, 1.7, -36], to: [-104, 2.2, -45.6] },
  s_flatiron: { label: "Flatiron from the park's corner", from: [21, 1.6, -57], to: [7, 20, 0] },
  s_park: { label: 'Madison Square Park, tree shade', from: [62, 1.7, -92], to: [20, 6, -60] },
  s_avenue: { label: 'up Fifth Ave', from: [-20, 1.7, -70], to: [-14, 13, -230] },
  s_w31: { label: 'W 31st St between two lamps, looking west', from: [-404, 0.95, -666.4], to: [-444, -0.5, -666.4] }, // streets' camera
  // the Hotel Corwin's block, exteriors 3's cameras (boot there: --extra "cam=-256,2,-661,0,0" --heroes tl_corwin)
  c_corner: { label: 'the Hotel Corwin from the corner', from: [-256, 1.7, -661], to: [-283, 17, -680] },
  c_w31: { label: 'W 31st St, toward the Corwin', from: [-312, 1.7, -661.5], to: [-280, 7, -675] },
  c_w31w: { label: 'W 31st St, looking west', from: [-262, 1.7, -670], to: [-300, 6, -672] },
  c_door: { label: "the Corwin's door", from: [-277.5, 1.6, -668.5], to: [-282.6, 2.6, -675] },
  c_grand: { label: 'the Grand Hotel, Broadway', from: [-262, 1.7, -671], to: [-228, 14, -655] },
  // 42nd St and Times Square, exteriors 4's cameras (boot: --extra "cam=-604,2,-1634,0,0" --heroes "")
  n_nerves: { label: "Chock Full o' Nerves, Seventh Ave", from: [-604, 1.7, -1634], to: [-627, 16, -1613] },
  n_zephyr: { label: 'Zephyrtone, Broadway', from: [-592, 1.7, -1613], to: [-553, 27, -1602] },
  n_confused: { label: 'the Appalled tower, 42nd St', from: [-600, 1.7, -1537], to: [-586, 9, -1563] },
  n_times: { label: '42nd St toward Times Square', from: [-655, 1.7, -1538], to: [-585, 42, -1573] },
  n_square: { label: 'Times Square from the north', from: [-603, 1.7, -1712], to: [-590, 24, -1620] },
  w_23: { label: 'W 23rd St between Fifth and Sixth, looking west', from: [-230, 1.7, -24], to: [-300, 7, -22] },
  w_sixth: { label: 'Sixth Ave at W 27th, looking north', from: [-407, 1.7, -350], to: [-409, 9, -440] },
  n_grand: { label: 'Grand Central, 42nd St', from: [287, 1.7, -1541], to: [287, 17, -1582] },
  s_fifth: { label: 'up Fifth from below 23rd, driving height', from: [-16, 0.95, 12], to: [-16, 0.95, -40] }, // streets' camera
  b_shade: { label: 'grey ball and cube, open shade on Broadway', from: [-10, 1.45, 1.6], to: [-9.8, 1.35, 0] },
  b_sun: { label: 'grey ball and cube, sunlit side of 23rd', from: [-60, 1.45, -40.4], to: [-59.8, 1.35, -42] },
  b_lamp: { label: 'grey ball and cube, W 23rd', from: [-40, 1.45, -29.4], to: [-39.8, 1.35, -31] },
  s_above: { label: 'over the square', from: [30, 60, 40], to: [40, 0, -200] },
  lamps: { label: 'W 23rd St, one under a lamp, one between two', from: [-68, 1.6, -31.5], to: [-80, 1.0, -28.6] },
  edge: { label: 'car and people on the shadow line, Fifth Ave', from: [-13.6, 1.6, -25.4], to: [-18.4, 0.95, -19.4] },
  edge_low: { label: 'the same, 23rd St with a low sun', from: [-44.5, 1.6, -32.2], to: [-34, 1.2, -28.6] },
});
const shots = arg('shots', 'prow_plaza,well,awnings,doorway').split(','), times = arg('times', '15:00').split(','), weathers = arg('weather', 'clear,overcast').split(','), gis = arg('gi', '0,1').split(','), quality = arg('quality', 'high'), name = arg('name', 'board'), [W, H] = arg('size', '960x540').split('x').map(Number);
for (const s of [...shots, ...arg('set', '').split(',').filter(Boolean).map((x) => x.split('@')[0])]) if (!SHOTS[s]) throw new Error(`no shot ${s}: ${Object.keys(SHOTS)}`);
fs.mkdirSync(OUT, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 250)); }
const gpu = has('webgpu'), browser = await chromium.launch({ args: gpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t0 = Date.now(), say = (s: string) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${s}`);
/* eslint-disable @typescript-eslint/no-explicit-any */
interface Tile { gi: string; key: string; file: string; stats: any }
const live = arg('live', '');
const SET = arg('set', '').split(',').filter(Boolean).map((x) => { const [a, w] = [x.slice(0, x.indexOf('@')), x.slice(x.indexOf('@') + 1)]; return { s: a, time: w.slice(0, 5), w: w.slice(6) || 'clear' }; });
async function one(variant: string): Promise<{ tiles: Tile[]; boot: any; errs: string[] }> {
  const [gi0, ...more] = variant.split(';'), gi = variant, own = Object.fromEntries(new URLSearchParams(more.join('&')));
  const page: Page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), errs: string[] = [], tiles: Tile[] = [];
  const push = errs.push.bind(errs); errs.push = (...e) => { for (const x of e) if (!errs.includes(x)) say(`gi=${gi} ERROR: ${x.slice(0, 300)}`); return push(...e); }; // seen at once, even if the run never ends
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /\[gi\]|\[wgpu\]|frame loop/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  if (gpu) await page.addInitScript({ path: path.join(ROOT, 'tools/gi/wgpuProbe.js') });
  await page.addInitScript('globalThis.__name = (f) => f'); // esbuild's keep-names helper, which page code doesn't have
  // count draws where they happen (three's info counts post passes unevenly); passes: backend.beginRender, as PERF does (boards before 2026-12-24 counted framebuffer switches: 2 x passes - 1)
  await page.addInitScript(() => {
    const C = ((globalThis as any).__c = { draws: 0, passes: 0 }), G = WebGL2RenderingContext.prototype as any;
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = G[k]; G[k] = function (...a: any[]) { C.draws++; return o.apply(this, a); }; }
    const b = G.bindFramebuffer; G.bindFramebuffer = function (...a: any[]) { return b.apply(this, a); };
    const g = globalThis as any; if (g.GPURenderPassEncoder) { for (const P of [g.GPURenderPassEncoder.prototype, g.GPURenderBundleEncoder.prototype]) for (const k of ['draw', 'drawIndexed']) { const o = P[k]; P[k] = function (...a: any[]) { C.draws++; return o.apply(this, a); }; } const e = g.GPUCommandEncoder.prototype, r = e.beginRenderPass; e.beginRenderPass = function (...a: any[]) { return r.apply(this, a); }; }
  });
  const q = new URLSearchParams({ quality, fresh: '1', title: '0', hud: '0', minimap: '0', timescale: '0', seed: '1974', sim: '0', story: '0', sound: '0', autoq: '0', adaptive: '0', asynclink: '0', warm: '0', look: 'hdr', time: times[0], weather: weathers[0], cam: '0,2,-30,0,0', gi: gi0, ...own, ...(gpu ? {} : { webgl: '1' }), ...Object.fromEntries(new URLSearchParams(arg('extra', ''))) });
  await page.goto(`http://localhost:${PORT}/?${q}`);
  await page.waitForFunction(() => (window as any).__T74, null, { timeout: 900_000 });
  await page.evaluate(() => { const g = (window as any).__T74.gi; if (g) g.slices = 9999; }); // the fine light blends in over ~200 frames, minutes at this rig's frame rate
  await page.waitForFunction((ids) => { const T = (window as any).__T74, h = T.world.heroes; return T.world.idle && T.world.stats.ready > 0 && h && (!T.gi || T.gi.settled) && ids.every((i) => h.heroIds.has(i)); }, arg('heroes', 'wu186,flatiron,f200,w23_669').split(',').filter(Boolean), { timeout: 900_000, polling: 500 });
  await page.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(s); (window as any).__T74.freeze(); });
  say(`gi=${gi}: booted`);
  /** put this shot's car and people there: built once, moved between shots, away under the street when a shot has none */
  const stage = async (s: string) => { const at = await page.evaluate(async (st) => {
    const T = (window as any).__T74, W = window as any, V = T.THREE.Vector3; if (T.contact) T.contact.staged = [];
    const C = (W.__stage ??= { people: [], car: null });
    // the drawn ground, not the physics one (a few centimetres higher on park paths)
    const rc = new T.THREE.Raycaster(), ground: any[] = []; T.scene.traverse((o: any) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry?.index && o.receiveShadow && !W.__stage.car?.object.getObjectById(o.id)) ground.push(o); });
    const y = (x: number, z: number) => { const top = T.surfaceAt(x, z) + 0.3; rc.set(new V(x, top, z), new V(0, -1, 0)); rc.far = 0.8; const h = ground.flatMap((o) => rc.intersectObject(o, false)).map((q: any) => q.point.y).filter(Number.isFinite); return h.length ? Math.max(...h) : top - 0.3; };
    if (!C.car) C.car = T.createStaticCar(T.scene, 'bancroft', { x: 0, y: 0, z: 0, yaw: 0 }, { onGround: true, quality: T.quality, variant: 3 });
    const c = C.car.object; C.y0 ??= c.position.y; if (st?.car) { const [, x, z, a] = st.car, g = y(x, z); c.position.set(x, g + C.y0, z); c.rotation.y = (a * Math.PI) / 180; T.contact?.staged.push({ x, y: g, z, yaw: c.rotation.y, vclass: 'sedan' }); } else c.position.y = -50;
    for (let i = 0; i < 2; i++) {
      const p = st?.people[i], b = (C.people[i] ??= await T.chars.spawnAsync(T.scene, { seed: [42, 77][i], archetype: 'commuter' })); if (!p) { b.object.position.y = -50; continue; }
      const [, , x, z, a] = p, g = y(x, z); b.setGround(() => ({ y: g })); b.teleport(x, g, z, (a * Math.PI) / 180); for (let k = 0; k < 20; k++) b.update(0.05); T.contact?.staged.push({ x, y: g, z });
    }
    return [c.position.toArray(), ...C.people.map((b: any) => b.object.position.toArray())].map((v) => v.map((n: number) => +n.toFixed(2)));
  }, STAGE[s] ?? null); say(`staged ${s}: ${JSON.stringify(at)}`); };
  // --balls "x,z;x,z": a grey ball (18%) and a cube of the same grey side by side, 1.5 m up, the ball a person's light, the cube a wall's (oversight's test); their light is read
  // from the volume's copy at the same place too
  if (has('balls')) await page.evaluate((at) => { const T = (window as any).__T74, H = T.THREE, m = new H.MeshStandardNodeMaterial({ color: new H.Color().setRGB(0.18, 0.18, 0.18), roughness: 1, metalness: 0 }); for (const [x, z] of at) { const y = T.surfaceAt(x, z) + 1.5; const b = new H.Mesh(new H.SphereGeometry(0.2, 48, 32), m), c = new H.Mesh(new H.BoxGeometry(0.36, 0.36, 0.36), m); b.position.set(x, y, z); c.position.set(x + 0.45, y, z); for (const o of [b, c]) { o.castShadow = o.receiveShadow = true; T.scene.add(o); } } }, arg('balls', '').split(';').map((p) => p.split(',').map(Number)));
  const shoot = async (shots: string[], times: string[], weathers: string[], name: string) => {
  for (const s of shots) for (const time of times) for (const w of weathers) {
    if (has('stage')) await stage(s);
    const S = SHOTS[s], d = S.to.map((v, i) => v - S.from[i]);
    await page.evaluate(({ from, yaw, pitch, m, w }) => { const T = (window as any).__T74; T.setCamera(from[0], from[1] + 0.15 + (T.surfaceAt?.(from[0], from[2]) ?? 0), from[2], yaw, pitch); { const r = (yaw * Math.PI) / 180, px = from[0] + Math.sin(r) * 3, pz = from[2] + Math.cos(r) * 3; T.player?.teleport?.(px, (T.surfaceAt?.(px, pz) ?? 0) + 0.2, pz); } /* the houses' colliders, and with them where the sun falls, are kept round the player only */ T.worldClock.minutes = m; T.worldClock.weather = w; T.atmosphere.overcast = w === 'clear' ? 0 : 1; if (T.gi) T.gi.slices = 9999; },
      { from: S.from, yaw: (Math.atan2(-d[0], -d[2]) * 180) / Math.PI, pitch: (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI, m: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)), w });
    // settled: weather eased, light volume uploaded, every program linked, then some more frames (TAA, cascades)
    const tick = setInterval(() => { void page.evaluate(() => { const T = (window as any).__T74; return `overcast ${T.atmosphere.overcast.toFixed(2)}, links ${T.links.pending()}, world ${T.world.idle}, gi ${T.gi ? `${T.gi.stats.ready}/${T.gi.busy}/${T.gi.stats.relights}` : '-'}, frames ${T.drawnFrames}`; }).then((x) => say(`gi=${gi}: waiting: ${x}`)).catch(() => undefined); }, 15_000);
    await page.waitForFunction((w) => { const T = (window as any).__T74, A = T.atmosphere; return A.overcast === (w === 'clear' ? 0 : 1) && (!T.gi || T.gi.settled) && T.links.pending() === 0 && T.world.idle; }, w, { timeout: 240_000, polling: 300 }).finally(() => clearInterval(tick));
    const st = await page.evaluate(async (n) => { const T = (window as any).__T74, C = (globalThis as any).__c, f0 = T.drawnFrames, wait = (k: number) => new Promise<void>((r) => { const t = () => (T.drawnFrames >= k ? r() : setTimeout(t, 30)); t(); }); await wait(f0 + 4); if (T.gi) { T.gi.evT = 0; await wait(T.drawnFrames + 1); T.gi.ev = T.gi.evWant; } { const be = T.renderer.backend; if (!be.__counted) { be.__counted = true; const o = be.beginRender; be.beginRender = function (...x: any[]) { C.passes++; return o.apply(this, x); }; } } await wait(T.drawnFrames + 2); const a = { ...C }, fa = T.drawnFrames; await wait(fa + n); const k = T.drawnFrames - fa, m = T.renderer.info.memory; return { draws: (C.draws - a.draws) / k, passes: (C.passes - a.passes) / k, prof: T.prof.text(), mem: { ...m }, gi: T.gi ? { ...T.gi.stats, ev: T.gi.ev } : null, exposure: T.renderer.toneMappingExposure, sun: T.atmosphere.sun.intensity, hemi: T.atmosphere.hemi.intensity }; }, 6);
    const file = path.join(OUT, `.${name}_${s}_${time.replace(':', '')}_${w}_${gi.replace(/[^\w.]+/g, '-')}.png`);
    if (gpu) fs.writeFileSync(file, Buffer.from(await page.evaluate(() => (globalThis as any).__wgpu.readCanvas()), 'base64')); else await page.screenshot({ path: file, timeout: 120_000 });
    tiles.push({ gi, key: `${s} ${time} ${w}`, file, stats: st }); say(`gi=${gi}: ${s} ${time} ${w}  ${st.draws.toFixed(0)} draws, ${st.passes.toFixed(0)} passes, exposure ${st.exposure.toFixed(2)}${st.gi ? ` (eye +${st.gi.ev.toFixed(2)} EV)` : ''}`);
  }
  };
  if (has('drive')) {
    // Down Fifth at 50 km/h at 21:50, a picture every quarter second. This rig draws about a frame a second, so time is stepped by hand: each picture
    // moves the camera 3.47 m and grants the upload the slices of 15 frames; the worker gets at least the 250 ms it would have.
    const n = Number(arg('drive', '64')), kmh = Number(arg('speed', '50')), step = kmh / 3.6 / 4, dir = arg('dir', '.drive'), log: any[] = [], z0 = Number(arg('z', '70')), x0 = Number(arg('x', '-30')); fs.mkdirSync(path.join(OUT, dir), { recursive: true });
    await page.evaluate((m) => { const T = (window as any).__T74; T.worldClock.minutes = m; T.gi.slices = 9999; T.gi.rigDt = 0.25; }, Number(arg('minutes', '1310')));
    for (let i = 0; i < n; i++) {
      const at = await page.evaluate(async ({ x, z, i }) => {
        const T = (window as any).__T74, G = T.gi; if (i === 1) G.slices = 7 * 15; T.setCamera(x, 1.6 + T.surfaceAt(x, z), z, 0, 0); await new Promise((r) => setTimeout(r, 250));
        const f = T.drawnFrames; while (T.drawnFrames < f + (i ? 1 : 6)) await new Promise((r) => setTimeout(r, 20)); const t = G.trust.near.value;
        return { ahead: +(z - t.y).toFixed(1), side: +Math.min(x - t.x, t.z - x).toFixed(1), mix: +G.mix.toFixed(2), up: !!G.pending, fill: Math.round(G.stats.relightMs), blocks: [...G.state].map(([k, v]: any) => `${k}:${v.low ?? '-'}/${v.full ?? '-'}`).join(' ') };
      }, { x: x0, z: z0 - i * step, i });
      log.push({ i, z: +(z0 - i * step).toFixed(1), ...at }); await page.screenshot({ path: path.join(OUT, dir, `${String(i).padStart(3, '0')}.png`) });
      if (i % 8 === 0) say(`drive ${i}: ${JSON.stringify(log[i])}`);
    }
    fs.writeFileSync(path.join(OUT, `${name}_drive.json`), JSON.stringify(log)); say(`drive done: least street light ahead ${Math.min(...log.slice(1).map((l) => l.ahead))} m, to the side ${Math.min(...log.slice(1).map((l) => l.side))} m`);
  } else if (has('jump')) {
    // from a place whose light is not Madison's to 186 Fifth's corner in one frame (a cab ride, a mission start, a save): every picture of the first moments
    const q = SHOTS.corner, d = q.to.map((v, i) => v - q.from[i]), yaw = (Math.atan2(-d[0], -d[2]) * 180) / Math.PI, pitch = (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI;
    await page.evaluate(async () => { const T = (window as any).__T74, G = T.gi, w = ((globalThis as any).__w = async (n: number) => { const a = T.drawnFrames; while (T.drawnFrames < a + n) await new Promise((r) => setTimeout(r, 10)); }); T.worldClock.minutes = 1310; G.slices = 9999; T.setCamera(-278, 2 + T.surfaceAt(-278, -900), -900, 0, 0); await w(12); while (!T.world.idle || G.busy) await w(2); });
    say(`jump: away, blocks ${await page.evaluate(() => JSON.stringify([...(window as any).__T74.gi.state]))}`);
    const log: any[] = []; const t = Date.now();
    for (let i = 0; i < 14; i++) {
      log.push(await page.evaluate(async ({ f, yaw, pitch, i, t }) => { const T = (window as any).__T74, G = T.gi, w = (globalThis as any).__w; if (!i) { G.rigDt = 0.1; G.slices = 7; T.setCamera(f[0], f[1] + 0.15 + T.surfaceAt(f[0], f[2]), f[2], yaw, pitch); } await w(1); return { i, wall: Date.now() - t, cut: G.cut, show: +G.show.toFixed(2), on: +G.on.value.toFixed(2), mix: +G.mix.toFixed(2), busy: G.busy, up: !!G.pending, idle: T.world.idle, blocks: [...G.state].map(([k, v]: any) => `${k}:${v.low ?? '-'}/${v.full ?? '-'}`).join(' ') }; }, { f: q.from, yaw, pitch, i, t }));
      await page.screenshot({ path: path.join(OUT, `.jump_${String(i).padStart(2, '0')}.png`) }); say(`jump ${JSON.stringify(log[i])}`);
    }
  } else if (has('nudge')) {
    // the camera stands still and the boxes move under it: nothing may change
    for (const [k, S] of [['crossing', 1310], ['crossing', 900], ['corner', 1310]] as [string, number][]) {
      const q = SHOTS[k], d = q.to.map((v, i) => v - q.from[i]);
      await page.evaluate(async ({ f, yaw, pitch, m }) => { const T = (window as any).__T74, G = T.gi; if ((window as any).__u) G.update = (window as any).__u; T.worldClock.minutes = m; T.setCamera(f[0], f[1] + 0.15 + T.surfaceAt(f[0], f[2]), f[2], yaw, pitch); G.slices = 9999; const w = async (n: number) => { const a = T.drawnFrames; while (T.drawnFrames < a + n) await new Promise((r) => setTimeout(r, 30)); }; await w(8); while (!G.settled) await w(1); await w(3); }, { f: q.from, yaw: (Math.atan2(-d[0], -d[2]) * 180) / Math.PI, pitch: (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI, m: S });
      for (let i = 0; i < 4; i++) {
        const pl = await page.evaluate(async (i) => { const T = (window as any).__T74, G = T.gi, w = async (n: number) => { const a = T.drawnFrames; while (T.drawnFrames < a + n) await new Promise((r) => setTimeout(r, 30)); };
          if (i) { const [dx, dz] = [[32, 0], [32, -32], [-32, -64]][i - 1], c = (window as any).__c0; G.going = { near: [c.near[0] + dx, c.near[1] + dz], far: [c.far[0] + dx / 4, c.far[1] + dz / 4], walls: [c.walls[0] + dx / 4, c.walls[1] + dz / 4], high: [c.high[0] + dx / 8, c.high[1] + dz / 8] }; G.request(G.now()); while (G.busy) await w(1); await w(1); } else { (window as any).__u ??= G.update.bind(G); G.update = (r: any) => { if (G.pending) G.upload(r); }; (window as any).__c0 = JSON.parse(JSON.stringify(G.place)); } return JSON.stringify(G.place.near); }, i);
        await page.screenshot({ path: path.join(OUT, `.nudge_${k}_${S}_${i}.png`) }); say(`nudge ${k} ${S} ${i}: near box at ${pl}`);
      }
    }
  } else if (has('blend')) {
    // the full file blending in over the boot file at night, one picture per step (boot with gifine=0)
    const q = SHOTS.corner, d = q.to.map((v, i) => v - q.from[i]);
    await page.evaluate(async ({ f, yaw, pitch }) => { const T = (window as any).__T74, G = T.gi, w = (globalThis as any).__w = async (n: number) => { const a = T.drawnFrames; while (T.drawnFrames < a + n) await new Promise((r) => setTimeout(r, 30)); }; T.worldClock.minutes = 1310; T.setCamera(f[0], f[1] + 0.15 + T.surfaceAt(f[0], f[2]), f[2], yaw, pitch); G.slices = 9999; await w(8); while (!G.settled) await w(1); await w(6);
      (window as any).__u = G.update.bind(G); G.update = (r: any, c: any) => { if (G.pending) G.upload(r); else if (!G.busy && !G.fresh) void c; }; }, { f: q.from, yaw: (Math.atan2(-d[0], -d[2]) * 180) / Math.PI, pitch: (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI });
    for (let i = 0; i <= 6; i++) {
      const m = await page.evaluate(async (i) => { const T = (window as any).__T74, G = T.gi, w = (globalThis as any).__w; if (i === 1) { void G.fetchBlock(G.blocks[0], false); while (!G.fresh) await w(1); G.fresh = false; G.mix = 0; } if (i) { G.mix = Math.min(1, G.mix + 1 / 6); G.going = G.place; G.request(G.now(), i === 1); while (G.busy) await w(1); await w(2); } return G.mix; }, i);
      await page.screenshot({ path: path.join(OUT, `.blend_${i}.png`) }); say(`blend ${i}: mix ${m.toFixed(2)}`);
    }
  } else if (live) {
    for (let done = 0; ;) {
      const jobs = fs.existsSync(live) ? fs.readFileSync(live, 'utf8').split('\n').filter(Boolean) : [];
      if (done >= jobs.length) { await new Promise((r) => setTimeout(r, 300)); continue; }
      const j = JSON.parse(jobs[done++]); if (j.quit) break;
      try { if (j.eval) say(`eval: ${JSON.stringify(await page.evaluate(j.eval))}`); if (j.shots) await shoot(j.shots, j.times ?? times, j.weather ?? ['clear'], j.name); } catch (e) { say(`job failed: ${String(e).slice(0, 300)}`); }
      say(`job ${done} done`);
    }
  } else if (SET.length) for (const q of SET) await shoot([q.s], [q.time], [q.w], name);
  else await shoot(shots, times, weathers, name);
  const boot = await page.evaluate(() => { const T = (window as any).__T74; return { marks: T.load.marks.filter((m: [string, number]) => /baked/.test(m[0])), gi: T.gi?.stats ?? null, inputs: (globalThis as any).__wgpu?.inputCounts?.() ?? null, errors: T.frameGuard?.total }; });
  if (boot.inputs) for (const [k, v] of Object.entries(boot.inputs)) console.log(`inputs gi=${gi} ${k}: ${JSON.stringify(v)}`);
  await page.close(); return { tiles, boot, errs };
}
let res: Awaited<ReturnType<typeof one>>[] = [];
try { for (const g of live ? [gis.length === 1 ? gis[0] : '1'] : gis) res.push(await one(g)); } finally { await browser.close(); try { process.kill(-server.pid!); } catch { /* gone */ } }
if (live) process.exit(0);
const keys = res[0].tiles.map((t) => t.key), built = fs.statSync(path.join(ROOT, 'dist/index.html')).mtime.toISOString().slice(0, 16).replace('T', ' ');
// the commit the build was made from (the newest one before it), not wherever HEAD has moved to since
const sha = execFileSync('git', ['log', '-1', '--format=%h', `--before=${fs.statSync(path.join(ROOT, 'dist/index.html')).mtime.toISOString()}`], { cwd: ROOT }).toString().trim(), dirty = '';
const tiles = keys.flatMap((k) => res.map((r) => { const t = r.tiles.find((x) => x.key === k)!, [s, ...rest] = k.split(' '); return { file: t.file, label: `${SHOTS[s].label}, ${rest.join(' ')}: ${t.gi === '0' ? 'before' : t.gi === '1' ? 'baked light' : `baked light, ${t.gi.split(';').slice(1).join(' ').replace('sun=', 'sun x')}`}` }; }));
const out = path.join(OUT, `${name}.jpg`);
if (tiles.length) execFileSync('python3', ['-I', path.join(ROOT, 'tools/exteriors/compose.py'), out, `Baked light, ${quality}, ${gpu ? 'WebGPU' : 'WebGL2'}, look=hdr, ${sha}${dirty} built ${built} UTC. ${gis.length > 1 && gis[0].split(';')[0] === '0' ? "Left: today's lighting (?gi=0). Right: baked" : `All baked: ${gis.map((g) => `?gi=${g.replace(/;/g, '&')}`).join('  |  ')}`}`, JSON.stringify(tiles)], { stdio: 'inherit', env: { ...process.env, BOARD_COLS: String(gis.length) } });
fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ sha, built, quality, gpu, res: res.map((r) => ({ ...r, tiles: r.tiles.map(({ file: _f, ...t }) => t) })) }, null, 1));
for (const r of res) if (r.errs.length) console.log(`ERRORS gi=${r.tiles[0]?.gi}:`, [...new Set(r.errs)].slice(0, 8).join('\n  '));
if (!has('keep')) for (const t of tiles) fs.rmSync(t.file, { force: true });
