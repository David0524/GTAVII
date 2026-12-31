/**
 * The real game kept open for portraits: one page, then shots on request (a reload costs minutes in software GL, a shot seconds).
 *   npx tsx tools/faces/rig.ts --port 7401 [--dist dist-faces] [--webgpu] [--quality high] [--w 720] [--h 900] [--q "extra=1"]
 *   curl -s localhost:7401/shot -d '{"cast":["char.teddy_arce"],"place":"noon","dist":1,"yaw":0,"out":"/tmp/x"}'   -> out_<name>.png, JSON
 *   curl -s localhost:7401/eval -d 'T.renderer.info.render.triangles'      curl -s localhost:7401/stop -d x
 * Cast bodies come from host.actors (the cutscene path, hero detail), one at a time on the same mark, same camera.
 * WebGPU: frames wait for the GPU and the picture is read back from the stand-in canvas (wgpuProbe.js, from claude/perf-74).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), has = (k: string) => args.includes(`--${k}`), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(import.meta.dirname, '../..'), PORT = +arg('port', '7401'), GPU = has('webgpu'), t00 = Date.now();
const log = (m: string) => console.log(`[${((Date.now() - t00) / 1000).toFixed(0)} s] ${m}`);
const server = spawn('npx', ['vite', 'preview', '--outDir', arg('dist', 'dist-faces'), '--port', String(PORT + 1), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const kill = () => { try { process.kill(-server.pid!, 'SIGKILL'); } catch { /* gone */ } }; process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => process.exit(1));
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT + 1}/`)).ok) break; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 250)); }
const browser = await chromium.launch({ args: [...(GPU ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +arg('w', '720'), height: +arg('h', '900') }, deviceScaleFactor: 1 }); page.setDefaultTimeout(900000);
page.on('pageerror', (e) => log(`[pageerror] ${e.message.slice(0, 300)}`)); page.on('console', (m) => { if (/error|wgpu|\[characters\]/i.test(m.type() + m.text())) log(`[${m.type()}] ${m.text().slice(0, 240)}`); });
await page.addInitScript('globalThis.__name = (f) => f'); if (GPU) await page.addInitScript({ path: path.join(ROOT, 'tools/faces/wgpuProbe.js') });
// the marks: [x, floor y or null (street), z, heading the person faces (0 = -Z), clock, interior]
await page.goto(`http://localhost:${PORT + 1}/?quality=${arg('quality', 'high')}&fresh=1&title=0&hud=0&minimap=0&autoq=0&adaptive=0&sim=${arg('sim', '0')}&sound=0&seed=1974&timescale=0&look=hdr&time=12:00${GPU ? '' : '&webgl=1'}&${arg('q', '')}`);
await page.waitForFunction(() => (window as any).__T74?.host?.actors, null, { timeout: 600000 }); log('actors ready');
await page.evaluate(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 180000))])); log('idle');
await page.evaluate(() => {
  const W = window as any, T = W.__T74; W.T = T;
  T.renderer.domElement.classList.add('keep'); const st = document.createElement('style'); st.textContent = 'body * { visibility: hidden !important } canvas.keep { visibility: visible !important }'; document.head.appendChild(st);
  W.__fov = 60; Object.defineProperty(T.camera, 'fov', { get: () => W.__fov, set() { /* the rig's lens, not the game's */ } });
  let last = performance.now(); const f = () => { const n = performance.now(); if (W.__live) T.host.actors.update(Math.min(0.05, (n - last) / 1000)); last = n; requestAnimationFrame(f); }; W.__live = true; f();
  W.frames = async (n: number, cap = 90000) => { const a = T.drawnFrames, t = performance.now(); while (T.drawnFrames < a + n && performance.now() - t < cap) await new Promise((r) => setTimeout(r, 30)); };
  // the light has arrived: baked light loaded, blended in and not relighting, the eye adapted. Pictures taken a fixed number of frames after a
  // change of hour or place caught it half way: faces far too dark, or lit in hard patches (Nick's board 1)
  W.lit = async () => { const g = T.gi, t = performance.now(); let n = 0; if (!g?.stats) return 0; if (g.slices) g.slices = 999; // (all of a refill in one frame: here a frame takes seconds)
    const ok = () => g.settled !== undefined ? g.settled || (!g.stats.ready && performance.now() - t > 20000) : !g.busy && !g.pending;
    let run = 0; while (run < 3 && performance.now() - t < 240000) { await W.frames(1); n++; run = ok() ? run + 1 : 0; }
    for (let i = 0; i < 2; i++) { if (g.evWant !== undefined) g.ev = g.evWant; await W.frames(1); } return { n, on: g.on?.value, mix: g.mix, ready: g.stats.ready, ev: +(g.ev ?? 0).toFixed(2) }; };
  W.links = async () => { const t = performance.now(); while (performance.now() - t < 120000 && (T.links?.pending?.() ?? 0)) await new Promise((r) => setTimeout(r, 100)); };
});
const PLACES: Record<string, { x: number; y?: number; z: number; heading: number; hour: number; interior?: string }> = {
  noon: { x: 0.5, z: -26, heading: 3.14159, hour: 12 }, night: { x: 0.5, z: -26, heading: 3.14159, hour: 22.5 },
  lobby: { x: -279.05, y: 0.82, z: -677.6, heading: 3.14159, hour: 14, interior: 'interior.corwin_lobby' },
};
if (arg('places', '')) Object.assign(PLACES, JSON.parse(fs.readFileSync(arg('places', ''), 'utf8')));
let cur = ''; const headings: Record<string, number> = {};
let snapTo = ''; await page.exposeFunction('snap', async (k: string) => { const f = `${snapTo}_${k}.png`; if (GPU) fs.writeFileSync(f, Buffer.from(await page.evaluate(() => (window as any).__wgpu.readCanvas()) as string, 'base64')); else await page.screenshot({ path: f, timeout: 300000 }); });
async function shot(o: any) {
  const P = { ...PLACES[o.place ?? 'noon'], ...(o.at ?? {}) }, key = JSON.stringify(P), res: any[] = [];
  if (key !== cur) {
    const facing = await page.evaluate(async (P) => {
      const T = (window as any).T, C = T.worldClock; C.minutes = P.hour * 60 - 2; C.scale = 1; await (window as any).frames(3); C.minutes = P.hour * 60; C.scale = 0; C.weather = P.weather ?? 'clear'; await (window as any).frames(3);
      // sun: the person stands with the sun behind them (against the light) or facing it, degrees off the lens axis
      if (P.sun !== undefined) { const l = T.atmosphere.sunDir, len = Math.hypot(l.x, l.z); P.heading = Math.atan2(l.x / len, l.z / len) + (P.sun * Math.PI) / 180; }
      try { T.player.teleport(P.x + 1.5, (P.y ?? 0) + 0.5, P.z + 6); } catch { /* photo mode */ }
      T.setCamera(P.x, (P.y ?? 0) + 1.6, P.z + 2, 0, 0); if (P.interior) await Promise.race([T.interiors.ensure(P.interior), new Promise((r) => setTimeout(r, 90000))]);
      await Promise.race([T.whenIdle(), new Promise((r) => setTimeout(r, 90000))]); await (window as any).links(); return P.heading;
    }, P as any); headings[key] = facing; cur = key; log(`place ${o.place}`);
  }
  P.heading = headings[key] ?? P.heading;
  for (const id of o.cast as string[]) {
    snapTo = `${o.out ?? 'face'}_${id.replace('char.', '')}`;
    const t = Date.now(), r = await page.evaluate(async ({ P, id, o }) => {
      const W = window as any, T = W.T, A = T.host.actors, THREE = T.THREE, n = 'face';
      const pose = { x: P.x, y: P.y, z: P.z, heading: P.heading };
      if (!o.keep) { for (const k of ['face', 'face2']) A.despawn(k); if (!/^\d+$/.test(id)) { await A.preload?.([id]); A.spawn(n, id, pose); A.pose(n, pose, o.clip ?? 'idle_relaxed'); } }
      await W.frames(o.settle ?? 12);
      // a number is a passer-by's seed: built the way near people in play are
      if (W.__passer) { W.__passer.object.visible = false; W.__passer = null; }
      const seed = /^\d+$/.test(id) ? ((W.__passers ??= {})[id] ??= await T.chars.spawnAsync(T.scene, { seed: +id })) : null;
      if (seed) { W.__passer = seed; seed.object.visible = true; const g = P.y ?? T.surfaceAt?.(P.x, P.z, 3); seed.object.position.set(P.x, typeof g === 'number' ? g : g?.y ?? 0, P.z); seed.object.rotation.y = P.heading; for (let i = 0; i < 12; i++) { seed.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: P.heading, mode: 'walk' }); seed.update(0.05); } seed.object.updateMatrixWorld(true); }
      const seedHead = () => { let b: any; seed.object.traverse((m: any) => { if (!b && m.isSkinnedMesh) b = m.skeleton.bones.find((x: any) => x.name === 'Head'); }); return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).toArray(); };
      const h = (seed ? seedHead() : A.joint(n, 'Head')) as number[], a = P.heading + ((o.yaw ?? 0) * Math.PI) / 180, d = o.dist ?? 1, up = o.up ?? 0.05;
      // the lens is o.dist from the front of the face (the head joint sits about 8 cm behind it)
      const D = d + 0.08, cx = h[0] - Math.sin(a) * D, cz = h[2] - Math.cos(a) * D, cy = h[1] + up + (o.rise ?? 0);
      // (lookYaw: who they talk to stands beside the lens, this many degrees from straight ahead of the body)
      const la = o.lookYaw === undefined ? a : P.heading + (o.lookYaw * Math.PI) / 180, tx = h[0] - Math.sin(la) * 1.3, tz = h[2] - Math.cos(la) * 1.3; if (!o.look && o.lookYaw === undefined) o.look = 'camera';
      if (o.look !== 'none' && !seed) { const v = new THREE.Vector3(o.lookYaw === undefined ? cx : tx, cy, o.lookYaw === undefined ? cz : tz); let f = { root: pose, clips: [{ clip: o.clip ?? 'idle_relaxed', time: o.time ?? 0, weight: 1, layer: 'full', loop: true }], look: { at: v.toArray(), weight: 1 }, ik: {}, expr: o.expr ?? {}, visemes: o.visemes ?? {}, props: [], blinks: o.blinks ?? false }; A.perform(n, f); }
      const fov = o.fov ?? (2 * Math.atan(0.21 / d) * 180) / Math.PI; W.__fov = fov; T.camera.updateProjectionMatrix();
      // a passer-by with the living face the street gives them within 8 m (o.face), eyes on the lens or on o.lookYaw's point
      if (seed && o.face) { seed.setFace({}); for (let i = 0; i < 100 && !seed.faceRig; i++) await new Promise((r) => setTimeout(r, 100)); seed.lookAt(o.lookYaw === undefined ? new THREE.Vector3(cx, cy, cz) : new THREE.Vector3(h[0] + Math.sin(P.heading + (o.lookYaw * Math.PI) / 180) * 3, h[1] + 0.08, h[2] + Math.cos(P.heading + (o.lookYaw * Math.PI) / 180) * 3)); let q = 0; do { seed.update(0.04); } while (++q < 60 || (q < 200 && (seed.faceWeights?.eyeBlink_L ?? 0) > 0.3)); seed.object.updateMatrixWorld(true); }
      T.setCamera(cx, cy, cz, (a * 180) / Math.PI + 180, -(Math.atan2(o.rise ?? 0, D) * 180) / Math.PI); if (T.gi) T.gi.faceHeld = true; if (T.gi) T.gi.face = { p: h, share: Math.min(1, 0.24 / (2 * D * Math.tan((fov * Math.PI) / 360))) }; /* (?facestop=1: the picture opens a little for a close face in the shade) */ await W.links(); await W.frames(o.frames ?? 14); const lit = await W.lit();
      if (o.series) { for (const [k, visemes, expr] of o.series) { A.perform(n, { root: pose, clips: [{ clip: o.clip ?? 'idle_relaxed', time: 0, weight: 1, layer: 'full', loop: true }], look: { at: [cx, cy, cz], weight: 1 }, ik: {}, expr, visemes, props: [], blinks: false }); W.__live = true; for (let i = 0; i < 25; i++) A.update(0.03); await W.frames(3); W.__live = false; await W.frames(2); await (window as any).snap(k); } return { id, series: o.series.length, face: [...(function* () { let r: any; T.scene.traverse((m: any) => { if (m.isSkinnedMesh && m.geometry.userData.faceMoves) r = m; }); yield r?.geometry.attributes.position.count; })()] }; }
      if (o.look !== 'none' && !seed) { W.__live = !!o.live; await W.frames(o.hold ?? 3); }
      const box: any = { tris: 0, draws: 0, tex: {} }; const root = T.scene; root.traverse((m: any) => { if (m.isMesh && m.name) { /* counted by /eval when needed */ } });
      return { id, lit, head: h.map((v) => +v.toFixed(2)), fov: +fov.toFixed(1), info: { tris: T.renderer.info.render.triangles, draws: T.renderer.info.render.drawCalls }, box };
    }, { P, id, o } as any);
    const f = `${o.out ?? 'face'}_${id.replace('char.', '')}.png`;
    if (GPU) fs.writeFileSync(f, Buffer.from(await page.evaluate(() => (window as any).__wgpu.readCanvas()) as string, 'base64')); else await page.screenshot({ path: f, timeout: 300000 });
    await page.evaluate(() => { (window as any).__live = true; }); res.push({ ...r, file: f, s: (Date.now() - t) / 1000 }); log(`${f} ${(Date.now() - t) / 1000} s`);
  }
  return res;
}
/** one frame of tools/hair/film.ts: the person in play since /shot walks toward the lens, stops and looks round, on the film's clock */
async function film(o: { i: number; t: number; dt: number; file: string; shake?: boolean; still?: boolean }) {
  const lag = await page.evaluate(async (o) => {
    const W = window as any, T = W.T, A = T.host.actors, F = W.__film, V = 1.25, t = o.t, ch = A.body?.('face');
    if (o.shake) {
      // a head shaken "no": the head bone turned 32 degrees either way, 1.4 times a second, from 0.4 s to 2.6 s, then still
      const yaw = Math.atan2(F.dir[0], F.dir[1]), [x, , z] = F.at, hy = F.head[1], amp = Math.min(1, Math.max(0, (t - 0.4) * 5)) * Math.min(1, Math.max(0, (2.6 - t) * 8)), a = amp * 0.56 * Math.sin((t - 0.4) * 1.4 * 2 * Math.PI);
      ch.object.position.set(x, F.at[1], z); ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: yaw, mode: 'walk' }); ch.lookAt(new T.THREE.Vector3(x + F.dir[0] * 3, hy, z + F.dir[1] * 3)); W.__filmTime = t; ch.update(o.dt);
      let hair: any; ch.object.traverse((m: any) => { if (m.name === 'hairGroom') hair = m; }); const bone = hair.skeleton.bones.find((b: any) => /head/i.test(b.name)); ch.object.updateMatrixWorld(true);
      const up = new T.THREE.Vector3(0, 1, 0).applyQuaternion(bone.parent.getWorldQuaternion(new T.THREE.Quaternion()).invert()); bone.quaternion.premultiply(new T.THREE.Quaternion().setFromAxisAngle(up, a)); ch.object.updateMatrixWorld(true);
      const ca = yaw + 0.3; W.__fov = 18; T.camera.updateProjectionMatrix(); T.setCamera(x + F.dir[0] * 0.08 + Math.sin(ca) * 1.3, hy + 0.07, z + F.dir[1] * 0.08 + Math.cos(ca) * 1.3, (ca * 180) / Math.PI, 0); await W.frames(1);
      // how far the tips are from where the head alone would carry them, mm
      // (the vertex shader's sum for a tip on the top layer, 11 cm from the middle of the head, at eight places round it)
      const L = hair.userData.hair, p = new T.THREE.Vector3(), all: number[] = []; if (o.still) { L.sway.set(0, 0, 0); L.turn.set(0, 0, 0); }
      for (let v = 0; v < 8; v++) { const g = (v / 8) * 6.283; p.set(Math.sin(g) * 0.11, 0.08, Math.cos(g) * 0.11); all.push(L.turn.clone().cross(p).add(L.sway).length() * 1000); }
      all.sort((q, w) => q - w); return { deg: +((a * 180) / Math.PI).toFixed(1), mid: +(all[all.length >> 1] ?? 0).toFixed(1), max: +(all[all.length - 1] ?? 0).toFixed(1), visible: hair.visible };
    }
    const gone = t < 4 ? V * t : V * (4 + Math.min(0.5, t - 4) * (1 - Math.min(0.5, t - 4))), v = t < 4 ? V : Math.max(0, V * (1 - (t - 4) / 0.5));
    // it starts 5 m back and ends on the mark; the lens stays 1.5 m before the face, a little to one side
    const total = V * 4.25, k = gone - total, x = F.at[0] + F.dir[0] * k, z = F.at[2] + F.dir[1] * k, yaw = Math.atan2(F.dir[0], F.dir[1]);
    ch.object.position.set(x, F.at[1], z); ch.setLocomotion({ velocity: [F.dir[0] * v, 0, F.dir[1] * v], grounded: true, heading: yaw, mode: 'walk' });
    const turn = t < 5 ? 0 : 1.0 * Math.sin((t - 5) * 1.9) * Math.min(1, (t - 5) * 2), a = yaw + turn, hy = F.head[1];
    ch.lookAt(new T.THREE.Vector3(x + Math.sin(a) * 3, hy, z + Math.cos(a) * 3)); W.__filmTime = t; ch.update(o.dt);
    const ca = yaw + 0.55, cx = x + F.dir[0] * 0.08 + Math.sin(ca) * 1.45, cz = z + F.dir[1] * 0.08 + Math.cos(ca) * 1.45; W.__fov = 22; T.camera.updateProjectionMatrix();
    T.setCamera(cx, hy + 0.05, cz, (ca * 180) / Math.PI, 0); await W.frames(1);
  }, o);
  await page.screenshot({ path: o.file, type: 'jpeg', quality: 92, timeout: 300000 }); return lag ?? 'ok';
}
let q: Promise<unknown> = Promise.resolve();
http.createServer((req, rs) => { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { q = q.then(async () => {
  try { if (req.url === '/stop') { rs.end('bye\n'); await browser.close(); kill(); process.exit(0); }
    const r = req.url === '/shot' ? await shot(JSON.parse(b)) : req.url === '/film' ? await film(JSON.parse(b)) : req.url === '/reload' ? (await page.reload(), 'ok') : await page.evaluate(`(async()=>{const T=window.T,W=window;return (${b})})()`); rs.end(JSON.stringify(r) + '\n');
  } catch (e) { rs.end(JSON.stringify({ error: String(e).slice(0, 600) }) + '\n'); } }); }); }).listen(PORT, () => log(`READY ${PORT}`));
