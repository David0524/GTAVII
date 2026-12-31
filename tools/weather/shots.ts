/** Weather boards in the running game, one page per state. The sim runs; nothing is hidden or moved but the HUD.
 *    npx tsx tools/weather/shots.ts <dist> <out> <state,state…> [--tier=high] [--gpu] [--view=23rd] [--q=extra&params] [--pages=1] [--size=1280x720]
 *  States share a page (the hour and the weather are switched in the running game); --pages=N splits them over N pages.
 *  state = name@HH:MM@weather[@wetness[@view]], e.g. after1800@18:00@overcast@0.9@down
 *  --gpu runs WebGPU (tools/weather/wgpuProbe.js reads the picture back; each frame waits for the GPU). Default: WebGL2.
 *  Draws and passes are three's own counts over one whole drawn frame, written to <out>/<name>.json. */
import { chromium, type Page } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
type V3 = [number, number, number];
const VIEWS: Record<string, { at: V3; to: V3 }> = {
  '23rd': { at: [-22, 1.7, -33], to: [-60, 5, -30] },       // the finish line's wet-street view
  shops: { at: [-90, 1.7, -41.8], to: [-104, 2.2, -45.6] },
  down: { at: [-22, 1.7, -33], to: [-30, 0, -31] },         // the road a few metres ahead
  awning: { at: [-128.5, 1.7, -41], to: [-134.6, 0.7, -45.2] },
  awnings: { at: [-24, 1.7, -40.5], to: [-44, 3.6, -47.5] },  // the canvas awning on W 23rd, and the sidewalk under it
  lamp: { at: [-27, 1.7, -30], to: [-31, 0, -33] },          // steeply down at the road under the near lamp
  inside: { at: [-100, 1.7, -51], to: [-97, 1.4, -40] },     // in a shop on W 23rd, looking out
  fronts: { at: [-90, 1.7, -36], to: [-96, 3.2, -16] },      // the row houses on 23rd, across the street
  wall: { at: [-22, 1.7, -23], to: [-31, 2.2, -16.5] },      // brick, close
  trees: { at: [62, 1.7, -92], to: [20, 6, -60] },
  steam: { at: [-34, 1.7, -36.5], to: [-52, 2.4, -28.5] },  // W 23rd: a manhole and a stack
  herald: { at: [-331, 1.7, -912], to: [-331, 3, -945] },
  sky: { at: [-16, 1.7, -135], to: [2, 34, -5] },            // down Fifth to the Flatiron, open sky
  sunward: { at: [30, 75, -120], to: [-251, 248, 33] },       // from a roof towards the sun at 17:00 on June 21
  over: { at: [30, 60, 40], to: [40, 0, -200] },                 // integration's 'above': over the square, lower
  above: { at: [30, 170, 60], to: [70, 0, -330] },            // over Madison Square, for cloud shadows
  // single manholes
  v36: { at: [-903, 1.7, -1040], to: [-903, 3, -1069] }, v31: { at: [-75, 1.7, -667], to: [-47, 3, -667] }, v30: { at: [-540, 1.7, -117], to: [-569, 3, -117] },
  v8: { at: [-872, 1.7, 230], to: [-872, 3, 258] }, v45: { at: [-458, 1.7, -1792], to: [-488, 3, -1792] },
  vent6: { at: [-333, 1.7, -345], to: [-333, 3, -373] },
  ventpark: { at: [297, 1.7, -925], to: [297, 3, -955] },
  avenue: { at: [-20, 1.7, -70], to: [-14, 13, -230] },       // up Fifth
  sunset: { at: [-16, 1.7, -31], to: [-90, 12, -31] },        // west down 23rd
  // the Flatiron from the kerb at the park's south-west corner
  flatiron: { at: [21, 1.6, -57], to: [7, 20, 0] },
  gold: { at: [-30, 1.7, -14], to: [4, 26, 16] },             // the Flatiron's west side, from across Fifth
  towers: { at: [22, 1.7, -130], to: [140, 38, -110] },       // the west fronts over the park
  bryant: { at: [-262, 1.7, -1498.4], to: [-228, 1.4, -1498] },
  foot: { at: [-92, 1.7, -40.5], to: [-101, 1, -46] },        // the flags before the lit shop windows
  heraldwest: { at: [-322, 1.7, -905], to: [-392, 20, -948] }, // Herald Square, almost into the evening sun
  w30: { at: [-335, 1.7, -587], to: [-280, 9, -592] },
  critic: { at: [-14.6, 1.35, -24.6], to: [-34.38, 2.42, -27.39] }, // look critic's fixed camera at Fifth and W 23rd (docs/look/views.json, jam_night)
  after: { at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31] }, // the blind test's wet road (tools/look/spotList.ts after_rain: clear, wet 0.8, 18:10)
  feet: { at: [-14.6, 1.6, -24.6], to: [-19.5, 0, -25.4] },
  near: { at: [-14.6, 1.65, -24.6], to: [-20, 0.4, -31] }, // streets' near_road
  prow: { at: [8, 1.7, -62], to: [6, 24, 0] },
};
const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const [dist, out, list] = args, gpu = !!opt.gpu, tier = opt.tier ?? 'high', [W, H] = (opt.size ?? '1280x720').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const srv = await serve(dist), base = srv.base;
await loadTerrain(`${base}/data/terrain.bin`);
const poseOf = (name: string) => { const v = VIEWS[name], [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y;
  return [x, +y.toFixed(2), z, +(-Math.atan2(dx, -dz) * 180 / Math.PI).toFixed(1), +(Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI).toFixed(1)].join(','); };
const viewOf = (s: string) => s.split('@')[4] || (opt.view ?? '23rd');
const glArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const gpuArgs = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ args: gpu ? gpuArgs : glArgs });
type Dbg = { drawnFrames: number; whenIdle(): Promise<void>; setTime(t: string): void; worldClock: { weather: string }; weather: { rain: number; wet: number; pinRain: number | null; pinWet: number | null }; renderer: { info: { render: { drawCalls: number; triangles: number } }; backend: { beginRender(c: unknown): void } }; atmosphere?: unknown };
const T0 = Date.now(), at = () => `${((Date.now() - T0) / 1000).toFixed(0)} s`;
const run = async (states: string[]) => {
  const p: Page = await b.newPage({ viewport: { width: 192, height: 108 }, deviceScaleFactor: 1 }); p.setDefaultTimeout(+(opt.timeout ?? 400) * 1000);
  let log: string[] = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.text().slice(0, 600)); }); p.on('pageerror', (e) => log.push('PAGEERROR ' + e.message.slice(0, 400)));
  await p.addInitScript('globalThis.__name = (f) => f;'); // esbuild's helper, for the functions below
  if (gpu) {
    await p.addInitScript({ path: 'tools/weather/wgpuProbe.js' });
    // one frame at a time: without this the software GPU falls behind and memory climbs
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((t) => { const d = (globalThis as never as { __wgpu?: { dev?: { queue: { onSubmittedWorkDone(): Promise<void> } } } }).__wgpu?.dev; if (d) void d.queue.onSubmittedWorkDone().then(() => cb(t), () => cb(t)); else cb(t); }); });
  }
  const [, time0, weather0, wet0] = states[0].split('@');
  await p.goto(`${base}/?${gpu ? '' : 'webgl=1&'}quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time0}&weather=${weather0 === 'storm' ? 'rain' : weather0}${wet0 ? `&wetness=${wet0}` : ''}&seed=1974&autoq=0&warm=0&look=hdr&gi=1&clearhold=0&cam=${poseOf(viewOf(states[0]))}${opt.q ? '&' + opt.q : ''}`);
  await p.waitForFunction('window.__T74'); console.log(at(), 'game up');
  await p.evaluate(`window.__T74.worldClock.date = '${opt.date ?? '1974-06-20'}'`); // the day before the story: from June 21 its opening scene takes the camera after a while
  await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}' });
  await p.evaluate(`window.__T74.renderer.domElement.setAttribute('data-shot','1')`);
  let idle = false; void p.evaluate('window.__T74.whenIdle()').then(() => { idle = true; }, () => undefined);
  while (!idle) { await p.waitForTimeout(5000); if (opt.v) console.log(at(), await p.evaluate(`(() => { const T = window.__T74; return JSON.stringify({ frames: T.drawnFrames, ...T.world.stats, idle: T.world.idle, mode: T.mode }) })()`)); if (Date.now() - T0 > 400_000) throw new Error('the city never settled'); }
  if (!opt.nogi && !(await p.evaluate('!!window.__T74.gi'))) { console.error('NO BAKED LIGHT (gi is null): these pictures would not show the real light. --nogi=1 to take them anyway'); process.exit(1); }
  await p.waitForFunction('!window.__T74.gi || ((window.__T74.gi.slices = 9999), window.__T74.gi.settled ?? window.__T74.gi.mix === 1)'); // baked light blends its full bake in over ~200 frames; here in as few as it takes
  console.log(at(), 'city in');
  await p.waitForTimeout(+(opt.settle ?? 8000)); // the crowd and the cars are built after the city
  // the waits (streaming, the sky easing over) run on a tiny picture, or a software GPU spends them on pixels nobody sees
  const frames = async (n: number) => { const n0 = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames >= ${n0 + n}`); };
  for (const [i, state] of states.entries()) {
    const [name, time, weather, wet] = state.split('@');
    const have = await p.evaluate(({ time, weather, wet, first }) => {
      const T = (window as never as { __T74: Dbg }).__T74; if (!T.weather) return false;
      if (!first) { T.setTime(time); T.worldClock.weather = weather === 'storm' ? 'rain' : weather; }
      T.weather.pinRain = weather === 'storm' ? 1 : weather === 'rain' ? 0.7 : 0; T.weather.pinWet = wet ? +wet : weather === 'rain' || weather === 'storm' ? 1 : 0; return true;
    }, { time, weather, wet, first: i === 0 });
    if (i && have) await p.evaluate(`window.__T74.setCamera(${poseOf(viewOf(state))})`);
    if (opt.slide) await p.evaluate(`window.__T74.cloudSlide.set(${+opt.slide.split(',')[i] || 0}, 0)`); // cloud shadows: metres of drift, one per state
    if (!have && i) { console.log('this build has no weather handle: one state a page'); break; }
    if (opt.eval && !i) await p.evaluate(opt.eval); // a debugging switch, before the first picture
    if (opt.strike) await p.evaluate(`(() => { const s = window.__T74.storm, d = ${+opt.strike.split(',')[i] || 0}; if (!d) { s.hold = null; s.strike = null; s.flash = 0; return; } const k = s.make(7 + ${i}); k.distance = d; k.ground = ${(opt.bolt ?? '').split(',')[i] === '1'}; const e = window.__T74.camera.matrixWorld.elements; k.bearing = Math.atan2(-e[10], -e[8]) + 0.35; s.hold = k; })()`); // a strike held at its first instant, this many metres off in front
    // the sky eases in over ~3 s of game time, at most 0.25 s a frame
    await frames(i ? 60 : 4);
    // --wait=taxi|clear|-,...: one a state. Nothing is placed: it waits for the traffic to do it, four minutes at most
    const want = (opt.wait ?? '').split(',')[i], cond = { taxi: `n('taxi', -62, -21, -44, -20, 99) > 0`, clear: `n('', -8, 27, -60, -28, 99) <= 1` }[want ?? ''];
    if (cond) { const got = await p.waitForFunction(`(() => { const v = window.__T74.sim?.vehicles ?? [], n = (c, x0, x1, z0, z1, s) => [...v].filter((q) => (!c || q.vclass === c) && q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1 && Math.abs(q.speed) < s).length; return ${cond}; })()`, undefined, { timeout: 240_000, polling: 500 }).then(() => true, () => false); console.log(at(), name, want, got ? 'came' : 'did not come'); } await p.setViewportSize({ width: W, height: H }); await p.waitForFunction(`window.__T74.renderer.domElement.width > 192`); await frames(3);
    const info = await p.evaluate(async () => {
      const T = (window as never as { __T74: Dbg }).__T74;
      const be = T.renderer.backend, o = be.beginRender; let passes = 0; const sizes: string[] = [];
      be.beginRender = function (c: unknown) { passes++; const k = c as { width: number; height: number }; sizes.push(`${k.width}x${k.height}`); return o.call(this, c); };
      const until = (n: number) => new Promise<void>((r) => { const t = () => (T.drawnFrames >= n ? r() : requestAnimationFrame(t)); t(); });
      // draws by object name, to find what a build adds
      const names: Record<string, number> = {}, bd = be as unknown as { draw(ro: { object: { name: string; type: string; parent?: { name: string } }; material: { name: string; type: string } }, i: unknown): unknown }, d = bd.draw;
      bd.draw = function (ro, i) { const k = `${ro.object.name || ro.object.parent?.name || ro.object.type}|${ro.material.name || ro.material.type}`; names[k] = (names[k] ?? 0) + 1; return d.call(this, ro, i); };
      const n = T.drawnFrames; await until(n + 1); for (const k of Object.keys(names)) delete names[k]; passes = 0; sizes.length = 0; const d0 = performance.now(); await until(n + 2);
      const sh = (T as unknown as { shelter?: { stats: unknown } }).shelter?.stats ?? null;
      const st = (T as unknown as { steam?: { stats: unknown } }).steam?.stats ?? null;
      const res = { steam: st ? { ...(st as object) } : null, shelter: sh ? { ...(sh as object) } : null, draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles, passes, sizes: sizes.slice(), softwareFrameMs: Math.round(performance.now() - d0), weather: T.weather ? { rain: T.weather.rain, wet: T.weather.wet } : null };
      be.beginRender = o; bd.draw = d; return { ...res, names };
    });
    if (gpu) { fs.writeFileSync(`${out}/${name}.png`, Buffer.from(await p.evaluate('window.__wgpu.readCanvas()') as string, 'base64')); (info as Record<string, unknown>).gpu = await p.evaluate('({n: __wgpu.errorCount, e: __wgpu.errors.slice(0,4), failed: __wgpu.failed.map(f=>f.label+": "+f.message).slice(0,4), lost: __wgpu.lost, interStage: __wgpu.interStage})'); }
    else await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92 });
    const errs = await p.evaluate('window.__T74.guardText ? window.__T74.guardText() : null');
    await p.setViewportSize({ width: 192, height: 108 });
    fs.writeFileSync(`${out}/${name}.json`, JSON.stringify({ state, tier, backend: gpu ? 'webgpu' : 'webgl2', view: viewOf(state), pose: poseOf(viewOf(state)), size: `${W}x${H}`, ...info, errs, log: log.slice(0, 30) }, null, 1));
    console.log(at(), name, `draws ${info.draws} passes ${info.passes} frame ${info.softwareFrameMs} ms (software)`, log.filter((l) => !/404|deprecat|GPU stall/i.test(l)).slice(0, 4).join(' | ').slice(0, 900)); log = [];
  }
  await p.close();
};
const all = list.split(','), P = Math.min(all.length, +(opt.pages ?? 1));
try { await Promise.all(Array.from({ length: P }, (_, k) => run(all.filter((_s, i) => i % P === k)).catch((e) => console.log('FAILED', (e as Error).message.slice(0, 600))))); } finally { await b.close(); srv.close(); }
