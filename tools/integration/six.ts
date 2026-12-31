/**
 * Six fixed spots at noon, golden hour, night and in rain, with counts next to every picture: the before/after record
 * for each step of claude/integration-74. The sim runs (people and cars are part of what is checked).
 *
 *   npx tsx tools/integration/six.ts --dist=<dist> --out=<dir> [--tier=high] [--gpu] [--size=960x540]
 *        [--spots=23rd,shops,...] [--states=noon,golden,night,rain] [--q=extra&params]
 *
 * --more=<file.json> adds spots. A trip over tiles that come and go: --spots=w23rd,greeley,bway38,tsq44,w23rd --states=noon
 *
 * --gpu runs WebGPU on SwiftShader with tools/integration/wgpuProbe.js (from tools/perf): every frame waits for earlier
 * GPU work, and the picture is read back from the stand-in canvas. Default: WebGL2. Frame times here say nothing about a
 * graphics card. A picture is taken only after streaming is idle and no pipeline is pending; a spot that never gets there
 * is reported as `settled: false`, not passed over.
 */
import { holdStill } from '../look/holdStill';
import { lowerThird, noStreet } from './street';
import { chromium } from 'playwright';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { loadTerrain, heightAt } from '../../src/shared/terrain';

type V3 = [number, number, number];
export const SPOTS: Record<string, { at: V3; to: V3; room?: string; cam?: number[]; pose?: number[] }> = {
  '23rd': { at: [-22, 1.7, -33], to: [-60, 5, -30] },          // west along W 23rd: road, shops, traffic
  shops: { at: [-90, 1.7, -36], to: [-104, 2.2, -45.6] },      // storefronts and the sidewalk's people
  flatiron: { at: [21, 1.6, -57], to: [7, 20, 0] },            // the hero building from the park's corner
  park: { at: [62, 1.7, -92], to: [20, 6, -60] },              // Madison Square's trees and lawn
  avenue: { at: [-20, 1.7, -70], to: [-14, 13, -230] },        // up Fifth: distance, far cars, skyline
  above: { at: [30, 60, 40], to: [40, 0, -200] },              // over the square: far detail, shadows, roofs
  // the same views from the sidewalk or plaza, 1.4 m clear of the road, so no vehicle can stand on the camera: use these for new sets
  // (the four above stand in the road; they stay for comparing with older sets). --spots=walk takes all six
  w23rd: { at: [-29, 1.7, -42], to: [-75, 5, -31] },
  wshops: { at: [-90, 1.7, -42], to: [-104, 2.2, -45.6] },
  wflatiron: { at: [28, 1.6, -60], to: [7, 20, 0] },
  wavenue: { at: [-29, 1.7, -70], to: [-18, 13, -230] },
  // streets' two places for the same worn asphalt in sun: up Fifth from the driver's seat (inside the baked block), Broadway above W 27th (outside it)
  fifth: { at: [-16, 1.25, 12], to: [-18.5, 0.6, -40] },
  bway: { at: [-123.6, 1.7, -361.5], to: [-130, 0.6, -383] },
  // streets: W 33rd beside the Garden, a street again as in 1974, and the flower market on W 28th (4:00 to 9:30)
  bway29: { at: [-167, 1.7, -470], to: [-182, 5, -512] },
  w31: { at: [-228, 1.7, -664], to: [-262, 8, -678] },
  w33: { at: [-770, 1.7, -831.3], to: [-800, 2.2, -815] },
  w33drive: { at: [-640, 1.5, -826], to: [-700, 1.6, -824] },
  market: { at: [-556, 1.65, -436.2], to: [-546, 0.6, -439.6] },
  // story rooms (interiors 2): the whole camera as given, x, y, z, yaw, pitch; the player stands there too, or the rooms stay empty
  corwin: { at: [0, 0, 0], to: [0, 0, 1], cam: [-280.24, 2.47, -676.59, 4, -5] },
  loft: { at: [0, 0, 0], to: [0, 0, 1], cam: [-764.58, 30.97, -1138.71, 180, -8] },
  arden: { at: [0, 0, 0], to: [0, 0, 1], cam: [-913.34, 0.2, -1293.78, 120, -6] },
  south: { at: [-58.5, 1.65, -20.6], to: [-63, 0.8, -23] }, // look critic's taxi_shade: the south sidewalk of W 23rd, in the shade of its own row at 13:00
  // Chelsea (exteriors 7), from the sidewalks of W 23rd and the avenue corners
  chelsea: { at: [-668, 1.7, -43.5], to: [-706, 20, -16] },        // the Hotel Chelsea from across the street
  chelseafront: { at: [-705, 1.7, -44], to: [-705, 21, -16] },     // the same, straight on
  chelseaplate: { at: [-672, 23, -47], to: [-703, 23, -15] },      // where the Wurts Bros. photographer of the 1920s stood
  chelseadoor: { at: [-690, 1.7, -23.5], to: [-706, 4, -15] },     // the porch and the shops from the same sidewalk
  chelsearow: { at: [-800, 1.7, -43], to: [-742, 11, -15] },       // the hotel's western neighbors, back to the hotel
  perla: { at: [-866.8, 1.6, -162.6], to: [-861.6, 1.55, -158.7] }, // La Perla's window, Eighth Avenue at No. 288
  perlaout: { at: [-863.1, 1.3, -159.5], to: [-900, 7, -166] },    // from its middle stool, turned round to the avenue
  perlarow: { at: [-890, 1.7, -152], to: [-862, 6.5, -170] },      // Nos. 286 to 294 from across the avenue
  penn8: { at: [-866, 1.7, -112], to: [-945, 27, -142] },          // Penn South over Eighth Avenue, W 24th to W 25th
  penndoor: { at: [-900, 1.7, -372], to: [-910, 2.2, -379.2] },    // Delphine's entrance, the tower on W 27th
  bankcorner: { at: [-884, 1.7, -108], to: [-858, 3, -132] },     // 280-284 Eighth at W 24th
  w26corner: { at: [-884, 1.7, -280], to: [-860, 5, -258] },      // 320 and 306 Eighth from W 26th
  sixth22: { at: [-318, 1.7, 64], to: [-348, 9, 28] },             // Sixth at W 22nd: the Ehrich store
  sixth23: { at: [-318, 1.7, -34], to: [-350, 10, -8] },           // W 23rd and Sixth, southwest corner
  sixth24: { at: [-320, 1.7, -122], to: [-346, 8, -92] },          // Sixth from W 24th, west side
  sixth23e: { at: [-338, 1.7, -21], to: [-300, 32, -48] },         // the Masonic building
  sev23: { at: [-602, 1.7, -30], to: [-588, 7, -52] },             // Seventh at W 23rd, northeast corner
  sev26: { at: [-616, 1.7, -268], to: [-589, 9, -300] },           // Seventh from W 26th, east side
  sev24: { at: [-616, 1.7, -196], to: [-589, 12, -160] },          // Seventh from W 25th, east side, down to W 24th
  sev21: { at: [-614, 1.7, 136], to: [-588, 8, 106] },             // Seventh at W 21st: 189 to 209
  sev22w: { at: [-592, 1.7, 56], to: [-618, 9, 36] },              // Seventh at W 22nd, west side
  chelseawest: { at: [-752, 1.7, -40], to: [-716, 9, -16] },       // the hotel's western half: La Quijada, the tackle shop
  columba: { at: [-1054, 1.7, -181], to: [-1019, 8.5, -203] },      // St. Columba's church and school, W 25th (engine's third batch)
  columbaeast: { at: [-984, 1.7, -183], to: [-1012, 9, -203] },    // the school's front, the church behind it
  pennylantern: { at: [-1141, 1.7, -36], to: [-1168, 8, -8] },     // the diner's corner, Ninth and W 23rd
  eighth23: { at: [-868, 1.7, -23], to: [-903, 6, -62] },          // Penn South's shops at Eighth and W 23rd
  penn23: { at: [-1012, 1.7, -22], to: [-1090, 17, -60] },         // and from W 23rd, as the city's photograph of block 747
  eighth29w: { at: [-866, 1.7, -508], to: [-895, 7, -540] },       // Eighth at W 29th, west side: 383 to 401
  eighth28e: { at: [-890, 1.7, -430], to: [-862, 8, -464] },       // Eighth at W 28th, east side: 362 to 378
  eighth30e: { at: [-890, 1.7, -592], to: [-862, 15, -566] },      // Eighth at W 30th, east side: 390, 400, 402
  ninth29: { at: [-1163, 1.7, -503], to: [-1137, 5, -532] },       // Ninth at W 29th, east side: the bar, 336 to 340
  eighth23s: { at: [-889, 1.7, -40], to: [-858, 7, 4] },            // out of the subway at W 23rd and Eighth: 254 down to 236
  eighth23n: { at: [-882, 1.7, -30], to: [-858, 6, -56] },         // the same corner, north: 258 to 278 Eighth
  eighth22w: { at: [-866, 1.7, 52], to: [-896, 14, 20] },          // Eighth at W 22nd: 237 and the tower at 249
  w23mid: { at: [-478, 1.7, -40], to: [-505, 14, -14] },           // W 23rd between Sixth and Seventh: 148
  parcel: { at: [-1140, 1.7, -500], to: [-1172, 22, -530] },        // the parcel post building from Ninth and W 29th
  w23west: { at: [-945, 1.7, -42], to: [-990, 9, -16] },          // W 23rd west of Eighth, south side: 312 to 334
  w23west2: { at: [-1062, 1.7, -42], to: [-1105, 8, -16] },        // further west: 354 to 368
  w23church: { at: [-470, 1.7, -19], to: [-425, 9, -46] },         // W 23rd, north side: the church, 133
  w23n7: { at: [-585, 1.7, -19], to: [-530, 14, -47] },            // W 23rd from Seventh, north side: 167 down to 155
  side22: { at: [-960, 1.7, 53], to: [-1000, 6, 46] },            // W 22nd between Eighth and Ninth, brownstones
  terrace: { at: [-1150, 1.7, -22], to: [-1200, 24, -50] },       // London Terrace from W 23rd at Ninth
  terrace24: { at: [-1230, 1.7, -112], to: [-1262, 9, -101] },     // its gardens and porches on W 24th
  ninth22: { at: [-1150, 1.7, 60], to: [-1166, 6, 25] },           // Ninth Avenue from W 21st, houses with shops
  side20: { at: [-1000, 1.7, 210], to: [-1040, 6, 198] },          // W 20th between Eighth and Ninth, the Cushman row
  sev25: { at: [-618, 1.7, -190], to: [-572, 34, -235] },          // 275 Seventh, W 25th to W 26th
  houses25: { at: [-1300, 1.7, -192], to: [-1250, 24, -232] },     // Chelsea and Elliott Houses from W 25th
  side29: { at: [-1040, 1.7, -512], to: [-1080, 6, -524] },        // W 29th, the old brick row (block 753)
  ninth21: { at: [-1146, 1.7, 134], to: [-1168, 5.5, 114] },       // 183 to 193 Ninth: the corner house of 1831, wooden houses
  library20: { at: [-1140, 1.7, 204], to: [-1168, 7, 172] },       // the seminary's library
  church22: { at: [-958, 1.7, 61], to: [-953, 13, 43] },           // 315 W 22nd
  chapel26: { at: [-1052, 1.7, -279], to: [-1061, 6, -264] },      // 348 W 26th
  w23s256: { at: [-790, 1.7, -42], to: [-818, 9, -2] },            // 254 to 266 W 23rd
  church28: { at: [-1158, 1.7, -366], to: [-1126, 17, -402] },     // the brick church with the spire at Ninth and W 28th
  gillon: { at: [-556, 1.7, -19], to: [-557, 9, -46] },            // 163 to 169 W 23rd, straight on, as in the picture of 1973
  terracedoor: { at: [-1212, 1.7, -22], to: [-1221, 8, -47] },     // London Terrace, the entrance of a middle building
  side26: { at: [-405, 1.7, -272], to: [-450, 13, -276] },         // W 26th west of Sixth, lofts
  side24: { at: [-1175, 1.7, -116], to: [-1215, 6, -126] },        // W 24th west of Ninth
  side21: { at: [-880, 1.7, 132], to: [-930, 6, 124] },            // W 21st west of Eighth
  chelseanorth: { at: [-690, 1.7, -19.5], to: [-662, 10, -47] },   // the library and the YMCA opposite the hotel
  chw23w: { at: [-628, 1.7, -43], to: [-760, 12, -22] },           // W 23rd west from Seventh, south side
  chw23e: { at: [-838, 1.7, -43], to: [-700, 12, -22] },           // W 23rd east from Eighth, south side
  chw23n: { at: [-628, 1.7, -19], to: [-760, 12, -46] },           // W 23rd west from Seventh, north side
  ch6th: { at: [-346, 1.7, -19], to: [-480, 12, -30] },            // W 23rd west from Sixth
  // streets' new ground, their own cameras (tools/streets/views.ts)
  bway38: { at: [0, 0, 0], to: [0, 0, 1], pose: [-447.5, 4.839, -1165, 15.28, 0.1] },
  tsq44: { at: [0, 0, 0], to: [0, 0, 1], pose: [-588, 5.173, -1728, 13.5, -2.23] },
  w24cross: { at: [0, 0, 0], to: [0, 0, 1], pose: [-33, 1.234, -108, 45, -7.69] },
  greeley: { at: [0, 0, 0], to: [0, 0, 1], pose: [-317.3, 2.583, -758, 1.25, -1.09] },
  stand: { at: [0, 0, 0], to: [0, 0, 1], pose: [-230.5, 2.342, -648.9, 137.6, -6.88] }, // the newsstand's open side
  // rooms (look critic's cameras): heights are above the street door's floor. Not first in a list: the page opens outdoors
  diner: { at: [-35, 1.65, 0.4], to: [-46, 1.1, 0.9], room: 'diner' },
  bar: { at: [-68.4, 1.65, -48.5], to: [-66.6, 1.1, -60], room: 'bar' },
};
const STATES: Record<string, [string, string]> = { morning: ['08:00', 'clear'], forenoon: ['09:30', 'clear'], noon: ['13:00', 'clear'], rush: ['17:45', 'clear'], golden: ['19:15', 'clear'], neon: ['20:30', 'clear'], late: ['21:50', 'clear'], night: ['22:30', 'clear'], rain: ['15:00', 'rain'] };
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; }));
const DIST = path.resolve(opt.dist), OUT = path.resolve(opt.out), TIER = opt.tier ?? 'high', GPU = !!opt.gpu;
if (opt.more) Object.assign(SPOTS, JSON.parse(fs.readFileSync(opt.more, 'utf8'))); // --more=<file.json>: extra spots, { name: { at: [x, eye height, z], to: [x, y, z] } }
const [W, H] = (opt.size ?? '960x540').split('x').map(Number);
const ROAD = ['23rd', 'shops', 'flatiron', 'park', 'avenue', 'above'], WALK = ['w23rd', 'wshops', 'wflatiron', 'park', 'wavenue', 'above'];
const spots = opt.spots === 'walk' ? WALK : (opt.spots ?? ROAD.join(',')).split(','), states = (opt.states ?? 'noon,golden,night,rain').split(',');
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s] ${m}`);

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml' };
const missing = new Set<string>();
const srv = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f;
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { missing.add(q.url!.split('?')[0]); r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise<void>((r) => srv.listen(0, r));
const base = `http://localhost:${(srv.address() as { port: number }).port}`;
await loadTerrain(`${base}/data/terrain.bin`);
const pose = (n: string) => {
  if (SPOTS[n].pose) return [...SPOTS[n].pose!]; // x, y in the world, z, yaw, pitch as given
  const v = SPOTS[n], [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y;
  return [x, +y.toFixed(2), z, +(-Math.atan2(dx, -dz) * 180 / Math.PI).toFixed(1), +(Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI).toFixed(1)];
};
const browser = await chromium.launch({ args: GPU
  ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 192, height: 108 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(1_500_000);
let log: string[] = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${m.type()}: ${m.text().slice(0, 500)}`); });
page.on('pageerror', (e) => log.push(`PAGEERROR ${e.message.slice(0, 500)}`));
await page.addInitScript('globalThis.__name = (f) => f;');
if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
let failed = 0;
const cdp = await page.context().newCDPSession(page);
try {
  const [t0, w0] = STATES[states[0]];
  await page.goto(`${base}/?${GPU ? '' : 'webgl=1&'}quality=${TIER}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=${t0}&weather=${w0}&cam=${pose(spots[0]).join(',')}${TIER === 'ultra' && !GPU ? '&ultrapost=1' : ''}${opt.q ? '&' + opt.q : ''}`);
  await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0');
  say(`up: ${await page.evaluate('JSON.stringify({backend: __T74.backend, tier: __T74.quality})')}`);
  await page.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await page.evaluate(`__T74.renderer.domElement.setAttribute('data-shot','1')`);
  const frames = async (n: number) => { const k = await page.evaluate('__T74.drawnFrames') as number; await page.waitForFunction(`__T74.drawnFrames >= ${k + n}`, undefined, { polling: 100 }); };
  // idle is not enough: asyncLinks stops counting a link after 15 s, and 9.4 leaves an object out while its shader waits for the build
  // budget. So also: no pipeline still being made on WebGPU, and nothing put off, over several drawn frames in a row
  const settle = async (ms: number) => {
    const end = Date.now() + ms; let ok = false; void page.evaluate('__T74.whenIdle()').then(() => { ok = true; }, () => undefined);
    while (!ok && Date.now() < end) await page.waitForTimeout(500);
    for (let quiet = 0, last = -1; ok && quiet < 4;) {
      if (Date.now() > end) return false;
      const [f, busy] = await page.evaluate('[__T74.drawnFrames, (globalThis.__wgpu ? __wgpu.async.filter((x) => x[2] === -1).length : 0) + (__T74.builds?.skipped ?? 0) + (__T74.interiors?.stats?.pending ?? 0)]') as [number, number];
      if (busy) quiet = 0; else if (f !== last) quiet++; last = f; await page.waitForTimeout(300);
    }
    return ok;
  };
  // the photographic sky loads its pair of pictures for the hour, then eases in by frame time: wait for it, or the hour is wrong
  const sky = () => page.waitForFunction('!__T74.atmosphere?.hdri || __T74.atmosphere.hdri.amount.value >= __T74.atmosphere.hdri.maxAmount - 0.01', undefined, { polling: 200, timeout: 180_000 }).then(() => true, () => false);
  // a tile keeps its plain shell, without curbs and detail, until every new front on it is in; world.idle does not know about that.
  // Says how many drawn frames it took from the arrival: a few are a picture tool's business, hundreds are a player's
  const NEAR = `(() => { const T = __T74, H = T.world?.heroes; if (!H) return [0, 0]; const c = T.camera.position, near = [...H.heroes.values()].filter((h) => { const b = h.box ?? H.boxOf(h.id); return Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[1]), Math.max(b[2] - c.z, 0, c.z - b[3])) < 120; }); return [near.filter((h) => H.heroIds.has(h.id)).length, near.length]; })()`;
  const frontsIn = async (name: string, f0: number) => {
    const at = await page.evaluate(NEAR) as number[], ok = await page.waitForFunction(`(([a, b]) => a >= b)(${NEAR})`, undefined, { polling: 500, timeout: 300_000 }).then(() => true, () => false), end = await page.evaluate(NEAR) as number[];
    if (at[0] < at[1] || !ok) say(`${ok ? '' : 'FAIL '}${name}: ${at[0]} of ${at[1]} near fronts in when the tiles were idle, ${end[0]} of ${end[1]} at the picture, ${await page.evaluate(`__T74.drawnFrames - ${f0}`)} frames after arriving`);
    if (!ok) process.exitCode = 1; return { near: end, atIdle: at };
  };
  // baked light blends in over ~200 frames (a build without it has no `gi`): give it all its slices, and wait for the full blend
  const baked = () => page.waitForFunction('!__T74.gi || ((__T74.gi.slices = 9999), (__T74.gi.settled ?? (__T74.gi.mix === 1 && !__T74.gi.busy)) === true)', undefined, { polling: 200, timeout: 240_000 }).then(() => true, () => false);
  // what the page is doing, once a minute: a slow software GPU and a hang look the same from outside
  setInterval(() => { void Promise.race([page.evaluate(`JSON.stringify({ frames: __T74.drawnFrames, putOff: __T74.builds?.skipped ?? null, idle: __T74.world.idle, chunks: __T74.world.stats, links: __T74.links?.stats?.pending ?? null, sky: __T74.atmosphere?.hdri?.amount.value, gi: __T74.gi ? [__T74.gi.mix, __T74.gi.busy] : null, gpu: globalThis.__wgpu ? [__wgpu.errorCount, __wgpu.failed.length, __wgpu.lost.length, __wgpu.async.filter((x) => x[2] === -1).length] : null })`), new Promise((r) => setTimeout(() => r('main thread busy for 30 s'), 30_000))]).then((x) => say(`  .. ${String(x).slice(0, 420)}`), () => undefined); }, 60_000);
  if (!(await settle(GPU ? 1_500_000 : 300_000))) say('WARNING: the city never settled at the first spot');
  await page.waitForTimeout(8000); // people and cars are built after the city
  // --car: a taxi built the way the game builds single cars, at the curb of the w23rd view (look critic: its glass and lamp programs were refused on WebGPU)
  if (opt.car) await page.evaluate(() => { const T = (window as any).__T74; T.createStaticCar(T.scene, 'bancroft_cab', { x: -40, y: T.surfaceAt(-40, -36.5) ?? 0, z: -36.5, yaw: Math.PI / 2 }, { onGround: true, quality: T.quality, variant: 3 }); });
  for (const st of states) {
    await page.evaluate(([t, w]) => { const T = (window as any).__T74; const [h, m] = t.split(':').map(Number); T.worldClock.weather = w; if (T.setTime) T.setTime(t); else T.worldClock.minutes = h * 60 + m;
      // rain eases in and streets soak for 90 s of real time: go straight to where this weather ends up (look critic's fix), or two builds differ
      if (T.weather) { T.weather.rain = w === 'rain' ? T.weather.intensity : 0; T.weather.wet = w === 'rain' ? Math.min(1, T.weather.rain * 2.5) : 0; } }, STATES[st]);
    for (const sp of spots) {
      const name = `${sp}-${st}`;
      const ps = pose(sp), S = SPOTS[sp];
      if (S.room) { // wait for the nearest room of that kind, and stand on its floor
        const y0 = await page.evaluate(async ([kind, x, z]) => { const T = (window as any).__T74; let best = 1e9, id = '', y = NaN; for (const e of T.interiors.allUnits()) { const u = e.u ?? e, d = Math.hypot(u.ox + u.ux * u.door.t - x, u.oz + u.uz * u.door.t - z); if (u.kind === kind && d < best) { best = d; id = u.id; y = u.y; } } await Promise.race([T.interiors.ensure(id), new Promise((r) => setTimeout(r, 60000))]); return y; }, [S.room, S.at[0], S.at[2]] as [string, number, number]);
        ps[1] = +(y0 + S.at[1]).toFixed(2); ps[4] = +(Math.atan2(S.to[1] - S.at[1], Math.hypot(S.to[0] - S.at[0], S.to[2] - S.at[2])) * 180 / Math.PI).toFixed(1);
      }
      if (S.cam) { ps.splice(0, 5, ...S.cam); await page.evaluate(([x, y, z, yaw]) => { const T = (window as any).__T74; T.player.teleport(x, y - 1.6, z, yaw * Math.PI / 180); T.scene.traverse((o: any) => { if (/^character:char\.teddy_arce/.test(o.name)) o.traverse((m: any) => m.layers.disableAll()); }); }, S.cam); } // (the lead stands where the camera is: without his body, or it looks out of his head)
      const arrived = await page.evaluate('__T74.drawnFrames') as number; await page.evaluate((p) => (window as any).__T74.setCamera(...p), ps);
      if (S.cam) await frames(120); // the room streams in
      // small picture while the sky eases over, streaming catches up and shadows refresh
      await frames(st === states[0] || sp !== spots[0] ? 12 : 60);
      let a = (await sky()) && (await settle(GPU ? 900_000 : 150_000)); const front = await frontsIn(name, arrived); a = (await settle(GPU ? 900_000 : 150_000)) && (await baked()) && a && front.near[0] >= front.near[1];
      // counts on the small picture (they do not depend on its size), then only a few full-size frames: a WebGPU one takes ~24 s here
      await cdp.send('HeapProfiler.collectGarbage'); // else the heap figure counts garbage: one build read 468 or 391 MB
      const heapMB = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576);
      const info = await page.evaluate(async () => {
        const T = (window as any).__T74, be = T.renderer.backend, oBegin = be.beginRender, oDraw = be.draw;
        let passes = 0; const by: Record<string, [number, number, number]> = {}; // draws, instances, triangles
        be.beginRender = function (c: unknown) { passes++; return oBegin.call(this, c); };
        be.draw = function (ro: any, i: unknown) {
          let o = ro.object, k = ''; for (let q = o; q && !k; q = q.parent) k = q.name; k ||= o.type;
          const e = (by[k] ??= [0, 0, 0]), c = o.isInstancedMesh ? o.count : 1, g = o.geometry, all = g?.index?.count ?? g?.attributes?.position?.count ?? 0; e[0]++; e[1] += c; e[2] += (Math.min(all, g?.drawRange?.count ?? Infinity) / 3) * (ro.group ? ro.group.count / Math.max(1, all) : 1) * c; return oDraw.call(this, ro, i);
        };
        const until = (n: number) => new Promise<void>((r) => { const t = () => (T.drawnFrames >= n ? r() : requestAnimationFrame(t)); t(); });
        await until(T.drawnFrames + 1); passes = 0; for (const k of Object.keys(by)) delete by[k];
        // several frames: a far shadow map's timed refresh doubles one frame's draws, so a single frame can lie. Median and worst
        const n = 8, f0 = T.drawnFrames, t0 = performance.now(), per: [number, number][] = [];
        for (let k = 1; k <= n; k++) { await until(f0 + k); per.push([T.renderer.info.render.drawCalls, T.renderer.info.render.triangles]); }
        const med = (i: 0 | 1) => [...per].sort((x, y) => x[i] - y[i])[n >> 1][i], worst = (i: 0 | 1) => Math.max(...per.map((x) => x[i]));
        const drawn = T.drawnFrames - f0, ms = (performance.now() - t0) / drawn; be.beginRender = oBegin; be.draw = oDraw;
        for (const e of Object.values(by)) { e[0] = +(e[0] / drawn).toFixed(1); e[1] = +(e[1] / drawn).toFixed(1); e[2] = Math.round(e[2] / drawn); }
        const c = T.camera?.position ?? { x: 0, z: 0 }, near = (l: any) => { let k = 0, all = 0; for (const e of l ?? []) { all++; if (Math.hypot(e.x - c.x, e.z - c.z) < 40) k++; } return [k, all]; };
        // every texture a drawn material holds, by name, with its size: who added the new ones
        const tex: Record<string, string> = {}; T.scene.traverse((o: any) => { for (const m of [o.material].flat()) if (m) for (const [k, v] of Object.entries(m) as [string, any][]) if (v?.isTexture) { const i = v.image; tex[v.uuid] = `${v.name || v.source?.data?.src?.split('/').pop() || k} ${i?.width ?? '?'}x${i?.height ?? '?'}${i?.depth > 1 ? 'x' + i.depth : ''} | ${o.name || m.name || o.type}`; } });
        const r = T.renderer.info;
        return { clock: T.worldClock.minutes, sun: +(T.atmosphere?.state?.sunElevation ?? NaN).toFixed(1), weather: T.worldClock.weather, rain: T.weather?.rain ?? null, wet: T.weather?.wet ?? null, gi: T.gi ? { mix: T.gi.mix, settled: T.gi.settled ?? null } : null, sky: T.atmosphere?.hdri ? [T.atmosphere.hdri.curA, T.atmosphere.hdri.curB, +T.atmosphere.hdri.amount.value.toFixed(2)] : null, screen: T.screen, mode: T.mode, draws: med(0), tris: med(1), worstDraws: worst(0), worstTris: worst(1), passes: +(passes / drawn).toFixed(1), geometries: r.memory.geometries, textures: r.memory.textures, softwareFrameMs: Math.round(ms), simPeds40mAll: near(T.sim?.peds), simCars40mAll: near(T.sim?.vehicles), prof: T.prof?.text?.() ?? null, guard: { ...T.frameGuard }.total ?? T.frameGuard?.total ?? null, frameState: T.frameState, by, texList: Object.values(tex).sort() };
      });
      const held = await holdStill(page, 80, GPU ? 600_000 : 240_000).catch((e) => ({ frames: 0, ms: 0, ready: false, error: String(e) })); (info as any).held = held; if (!held.ready) say(`${name}: near cars and people may still be simple (${JSON.stringify(held)})`); // (the look critic's: detailed forms are built over some 60 frames)
      await page.setViewportSize({ width: W, height: H });
      await page.waitForFunction('__T74.renderer.domElement.width > 192');
      await frames(4); const b = await settle(GPU ? 900_000 : 90_000); await frames(2);
      const ran = await page.evaluate('__T74.backend') as string; Object.assign(info, { heapMB, fronts: front });
      // a shader built while its tile was being unloaded can carry the wrong outputs and draw black (WebGPU, Ultra): only a trip with several tiles shows it
      const sh = await page.evaluate('({ wrong: __T74.shaderOutputs?.wrong?.length ?? null, stale: __T74.links?.stats?.stale ?? null, dropped: __T74.links?.stats?.dropped ?? null })') as { wrong: number | null; stale: number | null }; (info as any).shaders = sh;
      if (sh.wrong) { say(`FAIL ${name}: ${sh.wrong} shaders with the wrong outputs`); process.exitCode = 1; }
      // a lost WebGPU device makes the game reload on WebGL2 without a word: ask what runs now, not what was asked for
      if (ran !== (GPU ? 'webgpu' : 'webgl2')) { say(`FAIL ${name}: the game runs on ${ran}, not on ${GPU ? 'webgpu' : 'webgl2'}`); process.exitCode = 1; throw new Error(`wrong backend: ${ran}`); }
      if (GPU) {
        fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(await page.evaluate('__wgpu.readCanvas()') as string, 'base64'));
        (info as any).gpu = await page.evaluate('({errors: __wgpu.errorCount, first: __wgpu.errors.slice(0, 6), refused: __wgpu.failed.map((f) => f.label + ": " + f.message).slice(0, 8), lost: __wgpu.lost, totals: __wgpu.totalsNow()})');
      } else {
        await page.screenshot({ path: path.join(OUT, `${name}.png`) });
        (info as any).glError = await page.evaluate('__T74.renderer.backend.gl ? __T74.renderer.backend.gl.getError() : null');
      }
      const third = await lowerThird(page, path.join(OUT, `${name}.png`)); (info as any).lowerThird = third; if (noStreet(third)) { say(`FAIL ${name}: lower third mean ${third.mean}, ${Math.round(third.black * 100)}% black`); process.exitCode = 1; }
      await page.setViewportSize({ width: 192, height: 108 });
      const bad = log.filter((l) => !/404|deprecat|GPU stall|ReadPixels/i.test(l)); log = [];
      fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ name, tier: TIER, backend: ran, pose: pose(sp), size: `${W}x${H}`, settled: a && b, ...info, log: bad.slice(0, 40) }, null, 1));
      say(`${name}${a && b ? '' : ' NOT SETTLED'} clock ${(info.clock / 60).toFixed(2)} h sun ${info.sun} ${info.weather} sky ${info.sky} draws ${info.draws} tris ${(info.tris / 1e6).toFixed(2)}M passes ${info.passes} heap ${heapMB} MB peds ${info.simPeds40mAll} cars ${info.simCars40mAll}${GPU ? ` gpuErrors ${(info as any).gpu.errors} refused ${(info as any).gpu.refused.length} lost ${(info as any).gpu.lost.length}` : ` glError ${(info as any).glError}`}${bad.length ? ` | ${bad.length} messages: ${bad[0].slice(0, 200)}` : ''}`);
    }
  }
} catch (e) { failed = 1; say(`FAILED ${(e as Error).message.slice(0, 800)}`); for (const l of log.slice(0, 10)) say(`  ${l}`); }
if (missing.size) say(`missing files: ${[...missing].slice(0, 20).join(' ')}`);
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15_000))]); srv.close(); srv.closeAllConnections();
process.exit(failed || Number(process.exitCode ?? 0));
