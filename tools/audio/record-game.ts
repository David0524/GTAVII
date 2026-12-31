/**
 * Record the running game's own sound: out of the Corwin's lobby through its street door, along W 31st St toward Broadway, a short fight on
 * the way. The picture isn't drawn (a software renderer would take the whole machine); everything else is the game: sim, player, doors, blows.
 *   npx vite build && npx tsx tools/audio/record-game.ts out/dir [seconds=60]
 * Writes game.wav and cues.json (what played, when, how far away).
 */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import path from 'node:path'; import net from 'node:net'; import { mkdirSync, writeFileSync } from 'node:fs'; import { writeWavFloat } from './wav';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = process.argv[2], SEC = Number(process.argv[3] ?? 60); mkdirSync(OUT, { recursive: true });
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true }); process.on('exit', () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), page = await b.newPage({ viewport: { width: 320, height: 180 } });
page.setDefaultTimeout(600_000); await page.addInitScript('globalThis.__name = (f) => f;'); page.on('pageerror', (e) => console.log('page error', e.message.slice(0, 200)));
const open = async (at: string) => { await page.goto(`http://localhost:${PORT}/?webgl=1&quality=${process.env.Q ?? 'low'}&time=${process.env.TIME ?? '17:20'}&weather=${process.env.WEATHER ?? 'clear'}&at=${at}`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => (window as any).__T74); await page.evaluate(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 90_000))])); await page.waitForFunction(() => (window as any).__T74.audio?.debug.ambience, null, { polling: 500 }); };
let at = process.env.AT ?? '';
if (!at) { await open('-300,-690,0'); const p = await page.evaluate(() => { const T = (window as any).__T74, q = T.missions?.resolve?.('loc.corwin_hotel') ?? T.missions?.resolve?.('interior.corwin_lobby'); return q ? { x: q.x ?? q.at?.[0], z: q.z ?? q.at?.[1] } : null; }); console.log('the Corwin:', p); if (p) { at = `${p.x},${p.z},0`; await open(at); } }
else await open(at);
await page.evaluate(() => { const T = (window as any).__T74, R = T.renderer, draw = R.render; R.render = function (s: any, c: any) { if (s?.overrideMaterial) return draw.call(this, s, c); }; }); await page.mouse.click(160, 90); await page.waitForTimeout(12_000);
if (process.env.LOUD) await page.evaluate((p) => (window as any).__T74.audio.setLoudnessProfile(p), process.env.LOUD);
if (process.env.ONLY) await page.evaluate((o) => { const re = new RegExp(o); (window as any).__T74.audio.debug.vm.mute = { test: (n: string) => !re.test(n) }; }, process.env.ONLY); // one layer alone
const plan = await page.evaluate(async () => {
  const T = (window as any).__T74, A = T.audio, it = T.interiors; const L = [...it.live.values()].find((l: any) => /corwin_lobby/.test(l.id)) as any; if (!L) return { live: [...it.live.keys()].slice(0, 20) };
  const d = L.doors.find((q: any) => q.out.street), V = T.THREE.Vector3, o = d.out, mid = new V(o.hinge[0] + Math.cos(o.yaw) * o.w / 2, o.hinge[1], o.hinge[2] - Math.sin(o.yaw) * o.w / 2), n = new V(Math.sin(o.yaw), 0, Math.cos(o.yaw));
  const world = (v: any) => v.applyMatrix4(L.group.matrixWorld), a = world(mid.clone().addScaledVector(n, 2.6)), c = world(mid.clone().addScaledVector(n, -2.6)), ns = (p: any) => A.debug.geo.nearestStreet(p.x, p.z, 40)?.d ?? 99, inside = ns(a) > ns(c) ? a : c, outside = inside === a ? c : a;
  const x = A.debug.geo.intersections.filter((q: any) => /31/.test(q.a + q.b) && /Broadway/.test(q.a + q.b))[0]; return { door: o.id, inside: { x: inside.x, y: inside.y, z: inside.z }, outside: { x: outside.x, z: outside.z }, broadway: x ? { x: x.x, z: x.z } : null };
}); console.log(JSON.stringify(plan)); if (!(plan as any).inside) { await b.close(); process.exit(1); }
const res = await page.evaluate(async ([P, SEC]) => {
  const T = (window as any).__T74, A = T.audio, ctx: AudioContext = A.context, w = (ms: number) => new Promise((r) => setTimeout(r, ms)), pl = T.player;
  pl.teleport(P.inside.x, P.inside.y + 0.05, P.inside.z, Math.atan2(-(P.outside.x - P.inside.x), -(P.outside.z - P.inside.z))); await w(4000);
  const src = `registerProcessor('tap', class extends AudioWorkletProcessor { process(i) { const c = i[0]; if (c.length) this.port.postMessage([c[0].slice(), (c[1] ?? c[0]).slice()]); return true; } })`;
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); const tap = new AudioWorkletNode(ctx, 'tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); const Ls: Float32Array[] = [], Rs: Float32Array[] = []; let on = false; tap.port.onmessage = (e) => { if (on) { Ls.push(e.data[0]); Rs.push(e.data[1]); } };
  A.debug.mixer.limiter.connect(tap); const mute = ctx.createGain(); mute.gain.value = 0; tap.connect(mute).connect(ctx.destination);
  const cues: any[] = [], vm = A.debug.vm, play = vm.play.bind(vm); let t0 = 0; vm.play = (o: any) => { const at = typeof o.at === 'function' ? o.at() : o.at, l = vm.listener.position; if (on) cues.push({ t: +(ctx.currentTime - t0 + (o.delay ?? 0)).toFixed(2), name: o.name, d: at ? +Math.hypot(at[0] - l[0], at[1] - l[1], at[2] - l[2]).toFixed(1) : null }); return play(o); };
  A.on?.('subtitle', (e: any) => on && cues.push({ t: +(ctx.currentTime - t0).toFixed(2), say: e.speaker + ': ' + e.text })); A.dialogue.on('subtitle', (e: any) => on && cues.push({ t: +(ctx.currentTime - t0).toFixed(2), say: e.speaker + ': ' + e.text }));
  T.gameplay?.g?.on?.('melee', (e: any) => on && cues.push({ t: +(ctx.currentTime - t0).toFixed(2), melee: JSON.stringify(e).slice(0, 160) }));
  on = true; t0 = ctx.currentTime; const now = () => ctx.currentTime - t0, track: any[] = []; let cabs = 99; const watch = setInterval(() => { const p = pl.pos; let cab = 99, ped = 99; for (const v of T.sim.vehicles) if (v.vclass === 'taxi') cab = Math.min(cab, Math.hypot(v.x - p.x, v.z - p.z)); for (const q of T.sim.peds) ped = Math.min(ped, Math.hypot(q.x - p.x, q.z - p.z)); cabs = Math.min(cabs, cab); track.push([+now().toFixed(1), +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +cab.toFixed(1), +ped.toFixed(1)]); }, 1000);
  const face = (x: number, z: number) => { T.orbit.yaw = Math.atan2(-(x - pl.pos.x), -(z - pl.pos.z)); }, go = async (x: number, z: number, max: number) => { const e = now() + max; while (now() < e && Math.hypot(x - pl.pos.x, z - pl.pos.z) > 0.6) { if (!pl.guided) pl.guideTo([{ x, z }], 3); face(x, z); await w(150); } };
  await w(5000); await go(P.outside.x, P.outside.z, 8);
  const S = P.broadway, dx0 = S.x - P.outside.x, dz0 = S.z - P.outside.z, st = A.debug.geo.nearestStreet(P.outside.x, P.outside.z, 40), ax = st?.ax ?? dx0 / Math.hypot(dx0, dz0), az = st?.az ?? dz0 / Math.hypot(dx0, dz0), s = Math.sign(dx0 * ax + dz0 * az) || 1, far = Math.abs(dx0 * ax + dz0 * az) - 6;
  const tx = P.outside.x + ax * s * far, tz = P.outside.z + az * s * far; let fought = false;
  const key = (type: string, code: string) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'KeyV' ? 'v' : code, bubbles: true }));
  while (now() < SEC) {
    if (!fought && now() > SEC * 0.6) { // a tough steps in the way (gameplay's own fighter): a few rounds with him, light blows and one heavy
      fought = true; const g = T.gameplay.g, id = 'rec.tough', h = Math.hypot(tx - pl.pos.x, tz - pl.pos.z) || 1, ux = (tx - pl.pos.x) / h, uz = (tz - pl.pos.z) / h, px = pl.pos.x + ux * 4, pz = pl.pos.z + uz * 4;
      const a = g.spawnCombatant({ id, faction: 'hood', squad: 'rec', pos: [px, T.surfaceAt(px, pz), pz], yaw: Math.atan2(ux, uz), melee: 'weapon.fists', hp: 90, force: true }); cues.push({ t: +now().toFixed(2), note: a ? 'a tough steps in' : 'no fighter' });
      const end = now() + 12; let n = 0; while (a && a.alive && now() < end) { const q = a.pos, d = Math.hypot(q[0] - pl.pos.x, q[2] - pl.pos.z); face(q[0], q[2]); if (d > 1.3) { pl.guideTo([{ x: q[0], z: q[2] }], 1); await w(120); } else { pl.cancelGuide(); key('keydown', 'KeyV'); await w(++n % 4 === 0 ? 420 : 110); key('keyup', 'KeyV'); await w(480); } }
    }
    if (Math.hypot(tx - pl.pos.x, tz - pl.pos.z) > 1) { if (!pl.guided) pl.guideTo([{ x: tx, z: tz }], 3); face(tx, tz); } await w(150);
  }
  on = false; clearInterval(watch); await w(300); const n = Ls.reduce((k, c) => k + c.length, 0), f = new Float32Array(n * 2); let i = 0; for (let k = 0; k < Ls.length; k++) for (let j = 0; j < Ls[k].length; j++) { f[i++] = Ls[k][j]; f[i++] = Rs[k][j]; }
  let bin = ''; const u = new Uint8Array(f.buffer); for (let k = 0; k < u.length; k += 32768) bin += String.fromCharCode(...u.subarray(k, k + 32768)); return { pcm: btoa(bin), sr: ctx.sampleRate, cues, track, stats: A.stats.dialogue, nearestCab: cabs };
}, [plan as any, SEC] as const);
const buf = Buffer.from(res.pcm, 'base64'), f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4), n = f.length / 2, Lc = new Float32Array(n), Rc = new Float32Array(n); for (let i = 0; i < n; i++) { Lc[i] = f[2 * i]; Rc[i] = f[2 * i + 1]; }
writeWavFloat(path.join(OUT, 'game.wav'), Lc, Rc, res.sr); writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify({ plan, cues: res.cues, track: res.track, dialogue: res.stats }, null, 0)); console.log(`${(n / res.sr).toFixed(1)} s, nearest cab ${res.nearestCab.toFixed(1)} m, ${res.cues.length} cues`); await b.close(); process.exit(0);
