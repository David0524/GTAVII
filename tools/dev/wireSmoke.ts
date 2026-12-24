/**
 * Game-loop wiring smoke shot (HANDOFF_WIRING): built game, photo camera, waits for streaming and the sim,
 * lets traffic run, then shoots and prints sim / traffic counts.
 *   npx vite build && npx tsx tools/dev/wireSmoke.ts out.jpg "at=-8,-30,14" [&extra=params]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
// view: "cam=x,y,z,yaw,pitch&camrel=1" (photo camera) or "at=x,z,heading" (on foot, third-person camera)
const out = process.argv[2] ?? 'wire.jpg', view = process.argv[3] ?? 'cam=-8,1.7,-30,14,6&camrel=1', extra = process.argv[4] ?? '';
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
// WEBGPU=1: the WebGPU backend (what desktop Chrome runs) on SwiftShader's Vulkan, instead of forcing WebGL2
const webgpu = process.env.WEBGPU === '1';
const browser = await chromium.launch({ args: webgpu ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const logs: string[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(240_000);
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) logs.push(`http ${r.status()}: ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
  await page.goto(`http://localhost:${PORT}/?${webgpu ? '' : 'webgl=1&'}quality=${process.env.QUALITY ?? "low"}&timescale=0&${view}${extra.includes("time=") ? "" : "&time=12:30"}${extra}`);
  await page.waitForFunction(() => (window as any).__T74);
  await page.evaluate(() => (window as any).__T74.whenIdle());
  await page.waitForFunction(() => (window as any).__T74.load.marks.some(([n]: [string]) => n === 'sim')); await page.waitForFunction(() => (window as any).__T74.load.marks.some(([n]: [string]) => n === 'characters'));
  await page.waitForTimeout(12_000); // a few headless frames of traffic
  const info = await page.evaluate(() => { const T = (window as any).__T74; return { cars: T.sim?.vehicles.length, peds: T.sim?.peds.length, simMs: T.sim?.lastUpdateMs, draws: T.renderer.info.render.drawCalls, mode: T.mode, screen: T.screen, cam: T.camera.position.toArray().map((v: number) => +v.toFixed(1)), player: [T.player.pos.x, T.player.pos.y, T.player.pos.z].map((v: number) => +v.toFixed(1)), active: T.player.active, body: T.body ? { vis: T.body.object.visible, pos: T.body.object.position.toArray().map((v: number) => +v.toFixed(1)), inScene: !!T.body.object.parent, kind: T.body.constructor.name } : null, marks: T.load.marks.map(([n, t]: [string, number]) => `${n} ${(t / 1000).toFixed(1)}`).join(' | ') }; });
  console.log(JSON.stringify(info));
  // Character check (playtest 2026-12-03, "floating heads"): (a) no visible mesh may bind more than 8 vertex buffers
  // (WebGPU drops it silently; the engine's guard interleaves them, so this catches a regression), and (b) every skinned
  // character's standing height (skinned world bounds) in metres and its head-to-feet size on screen. A head-only body fails (a): it isn't drawn on WebGPU.
  const chars = await page.evaluate(() => {
    const T = (window as any).__T74, THREE = T.THREE, cam = T.camera, v = new THREE.Vector3(), w = new THREE.Vector3();
    const over: string[] = [];
    const bySkel = new Map<unknown, { m: number; px: number; d: number }>();
    T.scene.traverseVisible((o: any) => {
      if (!o.isMesh || !o.geometry) return;
      const seen = new Set(); for (const a of Object.values(o.geometry.attributes) as any[]) seen.add(a.isInterleavedBufferAttribute ? a.data : a);
      if (seen.size > 8) over.push(`${o.name || o.type}:${seen.size}`);
      // hair drops its CPU arrays after the first draw (characters' releaseAfterFirstDraw): precise bounds can't skin it
      const pa = o.geometry.attributes.position; if (pa && (pa.isInterleavedBufferAttribute ? pa.data.array : pa.array).length === 0) return;
      if (o.isSkinnedMesh && o.skeleton) {
        const bones = o.skeleton.bones, head = bones.find((b: any) => /head$/i.test(b.name)); if (!head) return;
        let lo = Infinity; for (const b of bones) if (/foot|toe/i.test(b.name)) { b.getWorldPosition(w); lo = Math.min(lo, w.y); }
        head.getWorldPosition(v); if (!isFinite(lo)) return;
        // stature: the skinned mesh's posed world bounds (shoes and hair included), not head-joint to ankle (that read 1.51)
        const bb = new T.THREE.Box3().setFromObject(o, true), m = bb.max.y - bb.min.y, d = v.distanceTo(cam.position);
        const a = v.clone().project(cam), b = w.set(v.x, lo, v.z).project(cam);
        // one entry per character: garments (shoes, hats) share the body's skeleton, so keep the tallest per skeleton
        const prev = bySkel.get(o.skeleton);
        if (!prev || m > prev.m) bySkel.set(o.skeleton, { m: +m.toFixed(2), px: Math.round(Math.abs(a.y - b.y) * 360), d: Math.round(d) });
      }
    });
    return { over: [...new Set(over)], guardPacked: T.vbGuard?.packed ?? null, people: [...bySkel.values()].sort((x, y) => x.d - y.d).slice(0, 12) };
  });
  console.log('chars', JSON.stringify(chars));
  if (await page.evaluate(() => (window as any).__T74.standInSeen)) { console.log('FAIL: the stand-in capsule was drawn in play (castReady should hold the card)'); process.exitCode = 1; }
  if (chars.over.length) { console.log('FAIL: meshes over 8 vertex buffers (not drawn on WebGPU):', chars.over.join(', ')); process.exitCode = 1; }
  if (process.env.PROBE) console.log('probe', await page.evaluate(process.env.PROBE)); // ad-hoc page expression
  // HOLD=KeyW:8000 holds a key (ms) after the probe, then PROBE2 runs (e.g. driving a car for a while)
  // HOLD=Mouse2:ms holds a mouse button instead (Mouse0 left, Mouse2 right: aim); SHOTMID=file shoots mid-hold
  if (process.env.HOLD) {
    const [key, ms] = process.env.HOLD.split(':'), btn = key === 'Mouse0' ? 'left' : key === 'Mouse2' ? 'right' : null;
    if (btn) { await page.mouse.move(640, 360); await page.mouse.down({ button: btn }); } else await page.keyboard.down(key);
    await page.waitForTimeout(+ms / 2);
    if (process.env.PROBEMID) console.log('probemid', await page.evaluate(process.env.PROBEMID));
    if (process.env.SHOTMID) await page.screenshot({ path: process.env.SHOTMID, type: 'jpeg', quality: 85 });
    await page.waitForTimeout(+ms / 2);
    if (btn) await page.mouse.up({ button: btn }); else await page.keyboard.up(key);
  }
  if (process.env.PROBE2) console.log('probe2', await page.evaluate(process.env.PROBE2));
  await page.screenshot({ path: out, type: 'jpeg', quality: 85 });
} finally { await browser.close(); stop(); }
console.log(logs.slice(-20).join('\n'));
