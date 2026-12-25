/**
 * Audio's hooks in the running game (requests 28 to 31): what the picture does, the sound hears.
 *   npx vite build && npx tsx tools/audio/game-hooks-check.ts          (WebGL on SwiftShader, Low, a small window)
 *  1. steam: audio plays the plumes one sees (STEAM_VENTS), not its own list;
 *  2. wind: the wind bed's gust follows Windblown's at the player;
 *  3. storm: every strike the game draws is one thunder, distance / 343 s later, and audio adds none of its own;
 *  4. cover: under a real awning in the rain the cover reads 1, in the open street 0;
 *  5. car: its door is heard as it opens and as it shuts, and the brake pedal reaches audio;
 *  6. doors: a real door is heard as it opens and as it shuts;
 *  7. the road: streets' Belgian block and manhole covers, and the flower market, are there.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import net from 'node:net';
const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } }; process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } }); page.setDefaultTimeout(600_000);
  await page.addInitScript('globalThis.__name = (f) => f;'); page.on('pageerror', (e) => fail(`page error: ${e.message.slice(0, 200)}`));
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=low&time=12:30&weather=rain&storm=1&at=${process.env.AT ?? '-873,-900,0'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => (window as any).__T74); await page.evaluate(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 120_000))]));
  await page.mouse.click(160, 90); await page.waitForFunction(() => (window as any).__T74.audio?.stats.state === 'running' && (window as any).__T74.audio.debug.ambience, null, { polling: 500 });
  // SwiftShader draws a rainy street at under one frame a second: from here on nothing is drawn but the rain-shelter map (a
  // scene with an override material), so the game's own loop, sim, weather and sound run at speed. No picture is judged here.
  await page.evaluate(() => { const R = (window as any).__T74.renderer, draw = R.render; R.render = function (s: any, c: any) { if (s?.overrideMaterial) return draw.call(this, s, c); }; }); await page.waitForTimeout(3000);
  console.log(`up: ${JSON.stringify(await page.evaluate(() => { const T = (window as any).__T74; return { screen: T.screen, mode: T.mode, frames: T.frames?.fps ?? null, pos: { ...T.player.pos } }; }))}`);
  // 1 and 2, sampled over 20 s; 3 counts strikes from the storm's own listeners
  const a = await page.evaluate(async () => {
    const T = (window as any).__T74, A = T.audio, amb = A.debug.ambience, w = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const strikes: number[] = [], heard: number[] = []; const f = (s: any) => { strikes.push(s.distance); setTimeout(() => heard.push(amb.lastThunder?.delay ?? -1), 0); }; T.storm.listeners.add(f);
    const n0 = amb.stats.events.thunder ?? 0, seen: number[] = [], bed: number[] = [], t0 = performance.now(); let frames = 0; const tick = () => { frames++; if (performance.now() - t0 < 60_000) requestAnimationFrame(tick); }; tick();
    while (performance.now() - t0 < 60_000) { seen.push(T.windblown.gust); bed.push(amb.gust); await w(250); }
    T.storm.listeners.delete(f); return { strikes, heard, thunders: (amb.stats.events.thunder ?? 0) - n0, seen, bed, fps: frames / 60, auto: amb.autoThunder, vents: amb.emitters.filter((e: any) => e.kind === 'steam').length, strength: T.storm.strength };
  });
  const corr = (x: number[], y: number[]) => { const m = (v: number[]) => v.reduce((p, q) => p + q, 0) / v.length, mx = m(x), my = m(y); let xy = 0, xx = 0, yy = 0; x.forEach((v, i) => { xy += (v - mx) * (y[i] - my); xx += (v - mx) ** 2; yy += (y[i] - my) ** 2; }); return xy / Math.sqrt(xx * yy + 1e-12); };
  const cw = corr(a.seen, a.bed); const { STEAM_VENTS } = await import('../../src/world/steamVents'); console.log(`1. steam vents: ${a.vents} heard, ${STEAM_VENTS.length} seen`); if (a.vents !== STEAM_VENTS.length) fail('steam heard and steam seen differ'); console.log(`2. wind: correlation with the gust one sees ${cw.toFixed(2)} (${a.fps.toFixed(1)} frames a second)`); if (cw < 0.7) fail('the wind does not follow the gusts');
  console.log(`3. storm ${a.strength.toFixed(2)}: ${a.strikes.length} strikes drawn, ${a.thunders} thunders; delays ${a.heard.map((d: number) => d.toFixed(1)).join(', ')} s`);
  if (a.auto) fail('audio still rolls its own thunder'); if (!a.strikes.length || a.thunders !== a.strikes.length) fail('strikes and thunders do not match'); if (a.strikes.some((d: number, i: number) => Math.abs(a.heard[i] - d / 343) > 0.01)) fail('thunder at the wrong moment');
  // 4 cover: the map itself says where an awning is near the player; stand there, then in the road
  const c = await page.evaluate(async () => {
    const T = (window as any).__T74, A = T.audio, w = (ms: number) => new Promise((r) => setTimeout(r, ms)), out: any = { awning: null, tried: 0, none: 0, heights: {} };
    const read = async (x: number, z: number) => { const y = T.surfaceAt(x, z); T.player.teleport(x, y + 0.05, z, 0); await w(5000); return { y, amount: A.coverTarget, kind: A.debug.env.coverKind, eased: A.debug.env.cover }; };
    // round the start, a block west of Eighth Avenue: with drawing off, the streets of another place would never show
    const start = { ...T.player.pos }, sx = start.x, sz = start.z;
    for (let r = 0.5; r < 60 && !out.awning; r += 0.5) for (let k = 0; k < 96 && !out.awning; k++) {
      const x = sx + r * Math.cos(k * Math.PI / 48), z = sz + r * Math.sin(k * Math.PI / 48), t = await T.shelter.canopyTops(T.renderer, x, z); out.tried++; if (!t) { out.none++; continue; }
      const y = T.surfaceAt(x, z), h = Math.min(...t) - y, b = h < -50 ? 'nothing' : h < 0.5 ? 'ground' : String(Math.round(h)); out.heights[b] = (out.heights[b] ?? 0) + 1;
      if (h > 2.2 && h < 3.9 && T.physics.ray(x, y + 1, z, 1, 0, 0, 0.35) === null && T.physics.ray(x, y + 1, z, -1, 0, 0, 0.35) === null && T.physics.ray(x, y + 2, z, 0, -1, 0, 1.2) === null) { const got = await read(x, z); if (Math.hypot(T.player.pos.x - x, T.player.pos.z - z) < 0.5) out.awning = { x, z, h, feet: T.player.pos.y - got.y, ...got }; }
    }
    out.open = await read(start.x, start.z); return out;
  });
  console.log(`4. cover: ${JSON.stringify(c)}`); if (!c.awning) fail('no awning found near the player'); else if (c.awning.amount !== 1 || c.awning.kind !== 'canvas') fail('an awning overhead is not heard'); if (c.open.amount !== 0) fail('covered in the open');
  // 5 car: sit in the nearest parked car, swing its door as movement's getting-in does, press the brake
  const v = await page.evaluate(async () => {
    const T = (window as any).__T74, A = T.audio, w = (ms: number) => new Promise((r) => setTimeout(r, ms)), P = T.player.pos;
    const near = [...T.sim.parkedCars(P.x, P.z, 80)].sort((p: any, q: any) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z)).slice(0, 12);
    for (const p of near) for (const s of [1.6, -1.6]) {
      const yaw = p.yaw ?? 0, x = p.x + Math.cos(yaw) * s, z = p.z - Math.sin(yaw) * s; T.player.teleport(x, T.surfaceAt(x, z) + 0.05, z, 0); await w(1500);
      if (!T.driving.tryEnter()) continue; await w(1500); const car = T.driving.car.v; if (car.doorOpen('driver') === null) { T.driving.tryExit(); await w(500); continue; } car.setDoor('driver', 0); for (let k = 0; k < 40 && car.doorOpen('driver') > 0; k++) await w(200); await w(600); /* getting in may still be swinging it */ const st = [...A.debug.vehicles.attached.values()].find((q: any) => q.v.id === car.id) as any, n0 = A.debug.vehicles.stats.doors;
      const trace: number[] = [], every = setInterval(() => trace.push(+car.doorOpen('driver').toFixed(2)), 200), swung = car.setDoor('driver', 1); await w(1500); const open = car.doorOpen('driver'); car.setDoor('driver', 0); await w(2500); clearInterval(every);
      car.setInput({ throttle: 0, brake: 0.8, steer: 0, handbrake: false }); return { entered: true, trace: trace.join(' '), swung, open, heard: A.debug.vehicles.stats.doors - n0, brake: st?.v.brake?.() };
    }
    return { entered: false, near: near.length };
  });
  console.log(`5. car: ${JSON.stringify(v)}`); if (!v.entered) fail('no car to get into'); else { if (v.heard !== 2) fail('the car door is not heard once each way'); if (!(v.brake! > 0.5)) fail('the brake pedal does not reach audio'); }
  // 6 a real door: ask interiors to hold one open (as gameplay does); it opens and, 8 s later, shuts
  const dr = await page.evaluate(async () => {
    const T = (window as any).__T74, A = T.audio, w = (ms: number) => new Promise((r) => setTimeout(r, ms)), said: string[] = [], d0 = A.door.bind(A); T.driving.tryExit(); A.door = (x: string, at: number[], o: any) => { said.push(`${x} ${o.material} ${at.every(Number.isFinite)}`); d0(x, at, o); };
    const it = T.interiors; for (let k = 0; k < 40 && ![...it.live.values()].some((L: any) => L.doors.length); k++) await w(1000);
    const all = [...it.live.values()].flatMap((L: any) => L.doors.map((d: any) => d)).filter((d: any) => !d.locked && !/b$/.test(d.out.id)), d = all[0]; if (!d) return { said, live: it.live.size };
    const ok = it.openDoor(d.out.id); await w(11_000); return { id: d.out.id, ok, said };
  });
  console.log(`6. doors: ${JSON.stringify(dr)}`); if (!dr.id) fail('no unlocked door near the start'); else if (dr.said.map((x: string) => x.split(' ')[0]).join() !== 'open,close' || dr.said.some((x: string) => !x.endsWith('true'))) fail('the door is not heard once each way');
  // 7 the road, its covers and the market
  const rd = await page.evaluate(() => { const T = (window as any).__T74, V = T.audio.debug.vehicles, P = T.player.pos; let n = 0, block = 0; for (let x = -200; x <= 200; x += 2) for (let z = -200; z <= 200; z += 2) { n++; if (V.blocksAt?.(P.x + x, P.z + z) > 0.5) block++; } return { block: block / n, covers: V.coversNear?.(P.x, P.z, 120).length ?? -1, loose: V.manholes.length, market: !!T.audio.trade?.market }; });
  console.log(`7. road: ${(rd.block * 100).toFixed(1)}% Belgian block round the start; ${rd.covers} covers within 120 m, ${rd.loose} of them loose and near; market ${rd.market}`); if (!(rd.block > 0.001 && rd.block < 0.3)) fail('no road surface'); if (!(rd.covers > 0)) fail('no covers'); if (!rd.market) fail('no market');
} finally { await browser.close(); stop(); }
console.log(fails ? `game hooks check FAILED (${fails})` : 'game hooks check passed'); process.exit(fails ? 1 : 0);
