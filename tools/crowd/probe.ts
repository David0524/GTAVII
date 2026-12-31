/**
 * The street crowd in the real game: who is drawn near the camera without a full-detail body, and why; plus shots.
 * Serves a built dist (--root <checkout>, run its build first) and needs CrowdRenderer's userData.crowd debug handle.
 *   npx tsx tools/crowd/probe.ts --root <checkout> --quality high --out <dir> [--time 17:30] [--at x,z,deg] [--cam x,y,z,yaw,pitch]
 *     [--shots 0,15,40] [--extra k=v&...] [--w 1600 --h 900] [--webgpu wgpuProbe.js]
 * --shots: seconds after the crowd's first template drew. Per crowd update it logs every on-screen person within 15 m:
 *   near | mid:pending (being built) | mid:cap (over the tier's near count) | mid:range (outside nearR) | mid:idle
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(arg('root', '.')), out = path.resolve(arg('out', 'probe')), quality = arg('quality', 'high');
fs.mkdirSync(out, { recursive: true });
// a run that fails must not leave an older run's pictures behind to be taken for its own
for (const f of fs.readdirSync(out)) if (f.startsWith(quality) && /\.(png|json)$/.test(f)) fs.unlinkSync(path.join(out, f));

async function main() {
  const port = 7200 + Math.floor(Math.random() * 700); // (browsers refuse some ports in the 6000s)
  const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  const kill = () => { try { process.kill(-server.pid!, 'SIGKILL'); } catch { /* gone */ } };
  process.on('exit', kill); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1));
  let sErr = '';
  await new Promise<void>((res, rej) => { const t = setTimeout(() => rej(new Error('preview did not start: ' + sErr)), 60000); server.stderr!.on('data', (d) => { sErr += d; }); server.stdout!.on('data', (d) => { if (/Local/i.test(String(d))) { clearTimeout(t); res(); } }); });
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const page = await browser.newPage({ viewport: { width: +arg('w', '1600'), height: +arg('h', '900') }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(900000);
  await page.addInitScript('globalThis.__name = (f) => f'); // esbuild's helper, missing in the page
  const logs: string[] = [];
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text().slice(0, 300)}`); });
  const wgpu = arg('webgpu', '');
  // --limit16: the graphics card offers 16 values between vertex and fragment stage and no more, as many players' do (the game asks for what is offered)
  if (args.includes('--limit16')) await page.addInitScript(() => { const L = (window as any).GPUSupportedLimits; if (L) Object.defineProperty(L.prototype, 'maxInterStageShaderVariables', { get: () => 16 }); });
  if (wgpu) await page.addInitScript({ path: path.resolve(wgpu) });
  // nothing is presented in this container, so nothing holds the game to the software GPU's pace: frames queued up for minutes
  // and a read-back waited behind them all. Each frame now waits for the last one's GPU work, as a presenting browser does
  if (wgpu) await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => { const d = (window as any).__wgpu?.dev; if (d) void d.queue.onSubmittedWorkDone().then(() => cb(performance.now())); else cb(performance.now()); }); });
  // --film secs: the game's own street at play speed. Once everyone is in, the page's clock is stepped by hand (24 a second), one picture a step
  const film = +arg('film', '0'), FPS = 24;
  if (film) await page.addInitScript(() => {
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), W = window as any; let t: number | null = null, id = 1e6; const q = new Map<number, FrameRequestCallback>();
    performance.now = () => t ?? now(); window.requestAnimationFrame = (cb) => { const k = ++id; q.set(k, cb); if (t === null) raf(() => { if (t !== null) return; const f = q.get(k); q.delete(k); f?.(now()); }); return k; };
    const cancel = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = (k) => { if (!q.delete(k)) cancel(k); };
    W.__clock = { hold: () => { t = now(); }, step: (ms: number) => new Promise<void>((r) => raf(() => { t! += ms; const l = [...q.values()]; q.clear(); for (const f of l) f(t!); r(); })) };
  });
  const q = new URLSearchParams({ quality, fresh: '1', title: '0', hud: '0', minimap: '0', autoq: '0', time: arg('time', '17:30'), ...(wgpu ? {} : { webgl: '1' }),
    ...(args.includes('--at') ? { at: arg('at', '') } : {}), ...(args.includes('--cam') ? { cam: arg('cam', ''), camrel: '1' } : {}), ...((args.includes('--ab') && !args.includes('--newonly')) || args.includes('--cpu') ? { crowdkeep: '1' } : {}), ...Object.fromEntries(new URLSearchParams(arg('extra', ''))) });
  if (args.includes('--log')) page.on('console', (m) => console.log(m.type(), m.text().slice(0, 220))), page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  const t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
  await page.goto(`http://localhost:${port}/?${q}`);
  const watch = args.includes('--log') ? setInterval(() => { void page.evaluate(() => { let c: any = null; (window as any).__T74?.scene.traverse((o: any) => { if (o.userData?.crowd) c = o.userData.crowd; }); return c && { ready: c.stats.templatesReady, toBuild: c.toBuild.length, flight: c.tplInFlight, pool: c.pool?.people.length ?? null, poolWait: c.poolWait, worker: c.workerReady, anims: c.animsReady, failed: c.workerFailed, agents: c.agents.size, frame: c.frameNo, baked: c.stats.bakedReady, drawn: (window as any).__T74.drawnFrames, veil: !!document.querySelector('.t74-veil.on'), pend: (window as any).__wgpu?.async.filter((q: any) => q[2] === -1).length, pipes: (window as any).__wgpu?.async.length, errs: (window as any).__wgpu?.errorCount, batch: c.batch?.drawn.people }; }).then((r) => console.log('crowd', JSON.stringify(r))).catch(() => undefined); }, 8000) : null; void watch;
  await page.waitForFunction(() => { let c: any = null; (window as any).__T74?.scene.traverse((o: any) => { if (o.userData?.crowd) c = o.userData.crowd; }); if (!c) return false; (window as any).__crowd = c; return c.stats.templatesReady > 0; }, null, { polling: 500 });
  console.log(quality, 'first template', el());
  // --umbrellas: three in five have one up, whatever the weather (crowd/umbrella.ts)
  if (args.includes('--umbrellas')) await page.evaluate(() => { const c = (window as any).__crowd, k = c.setAgents.bind(c); c.setAgents = (l: any[]) => { for (const a of l) a.umbrella = a.id % 5 < 3; k(l); }; });
  await page.evaluate(() => {
    const c = (window as any).__crowd, rec: any = ((window as any).__rec = { t0: performance.now(), updates: 0, by: {}, bad: [], cpu: [], clones: 0 }), orig = c.setAgents.bind(c), last = new Map(); rec.worker = []; c.worker?.addEventListener('error', (e: any) => rec.worker.push(String(e.message)));
    { const pm = c.worker?.postMessage.bind(c.worker); if (pm) c.worker.postMessage = (m: any, ...r: any[]) => { if (m.type === 'build') rec.worker.push(`post ${m.id} head ${!!m.head} lod ${m.lod} @${Math.round(performance.now() - rec.t0)}`); return pm(m, ...r); }; c.worker?.addEventListener('message', (e: any) => { if (e.data.type === 'built') rec.worker.push(`built ${e.data.id} @${Math.round(performance.now() - rec.t0)}`); }); }
    c.setAgents = (list: any[]) => {
      rec.arch ??= new Map(); for (const a of list) rec.arch.set(a.id, a.archetype);
      orig(list); rec.updates++; rec.cpu.push(c.stats.cpuMs);
      const t = Math.round(performance.now() - rec.t0);
      for (const a of list) {
        const st = c.agents.get(a.id); if (!st || !(st.d <= 15)) continue;
        c.sphere.center.set(a.x, a.y + 0.9, a.z); if (!c.frustum.intersectsSphere(c.sphere)) continue;
        const k = st.near ? 'near' : st.d > c.q.nearR ? 'mid:range' : st.pending ? 'mid:pending' : st.nearFrame !== c.frameNo ? 'mid:cap' : 'mid:idle';
        rec.by[k] = (rec.by[k] ?? 0) + 1;
        if (k !== 'near') { const p = last.get(a.id); if (!p || p.k !== k || t - p.t > 1000) { last.set(a.id, { k, t }); if (rec.bad.length < 4000) rec.bad.push([t, a.id, +st.d.toFixed(1), k, a.archetype]); } }
      }
    };
  });
  if (args.includes('--turn')) {
    // a fast 360: drawing stopped (software GL would stretch the clock), the real crowd, worker and camera otherwise
    const r = await page.evaluate(async () => {
      const c = (window as any).__crowd, cam = c.camera.clone(), list0: any[] = []; let list: any[] = list0; const sa = c.setAgents; c.setAgents = (l: any[]) => { list = l.slice(); return sa.call(c, l); };
      for (let k = 0; k < 600 && !list.length; k++) await new Promise((q) => setTimeout(q, 100));
      window.requestAnimationFrame = () => 0; await new Promise((q) => setTimeout(q, 500)); const fixed = list.map((a) => ({ ...a, speed: 0 }));
      cam.rotation.order = 'YXZ'; const yaw0 = cam.rotation.y, out: any = {};
      const run = async (name: string, secs: number, yaw: (t: number) => number) => { const a0 = c.stats.nearAsked ?? 0, b0 = c.stats.nearBuilds, t0 = performance.now(); let seen = 0, low = 0, n = 0, cpu = 0, kept = 0, shown = 0; while (performance.now() - t0 < secs * 1000) { cam.rotation.y = yaw0 + yaw(Math.min(1, (performance.now() - t0) / 1000 / secs)); cam.updateMatrixWorld(); c.camera = cam; sa.call(c, fixed); n++; cpu += c.stats.cpuMs; kept = c.stats.nearKept ?? 0; shown = c.stats.nearShown ?? 0; for (const a of fixed) { const s = c.agents.get(a.id); if (!s || !(s.d <= c.q.nearR)) continue; c.sphere.center.set(a.x, a.y + 0.9, a.z); if (!c.frustum.intersectsSphere(c.sphere)) continue; seen++; if (!s.near || s.nearFrame !== c.frameNo) low++; } await new Promise((q) => setTimeout(q, 16)); } out[name] = { updates: n, inView: +(seen / n).toFixed(1), lowPct: Math.round(100 * low / Math.max(1, seen)), asked: (c.stats.nearAsked ?? 0) - a0, built: c.stats.nearBuilds - b0, near: c.stats.near, shown, kept, cpuMs: +(cpu / n).toFixed(2) }; };
      await run('settle', 12, () => 0); await run('turn 1.5 s', 1.5, (t) => t * Math.PI * 2); await run('0.5 s after', 0.5, () => 0); await run('3 s later', 3, () => 0); await run('half turn', 0.75, (t) => t * Math.PI); await run('looking back 3 s', 3, () => Math.PI);
      return out;
    });
    console.log(quality, 'TURN', q.toString().includes('nearbydist') ? 'by distance' : 'by view'); for (const [k, v] of Object.entries(r)) console.log('  ', k.padEnd(18), JSON.stringify(v)); fs.writeFileSync(path.join(out, `${quality}_turn.json`), JSON.stringify(r)); await browser.close(); process.exit(0);
  }
  // --cpu: the crowd's own work a frame, old bodies and new by turns, 6 x 100 frames each. Drawing is stopped (software GL would sit in the
  // same thread's way); the real crowd walks on by itself, full-detail bodies off, so the numbers are the crowd renderer's alone
  if (args.includes('--cpu')) {
    // (nothing is drawn from the first list of people on: the templates and the pool are brought in from here)
    await page.waitForFunction(() => { const w = window as any, c = w.__crowd; if (!w.__list) { if (!w.__hook) { w.__hook = 1; const k = c.setAgents; c.setAgents = (l: any[]) => { if (l.length > 50) { w.__list = l.map((a) => ({ ...a })); window.requestAnimationFrame = () => 0; } return k(l); }; } return false; } if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 20, timeout: 900000 });
    console.log(quality, 'everyone in', el());
    const r = await page.evaluate(async () => {
      const c = (window as any).__crowd, sa = Object.getPrototypeOf(c).setAgents, list: any[] = (window as any).__list; c.q = { ...c.q, near: 0 };
      const out: any = { people: list.length }, run = (n: number, into?: any) => { for (let f = 0; f < n; f++) { for (const a of list) if (a.speed > 0) { a.x += Math.sin(a.yaw + c.yawOff) * a.speed / 60; a.z += Math.cos(a.yaw + c.yawOff) * a.speed / 60; } const t = performance.now(); sa.call(c, list); const ms = performance.now() - t; if (into) { into.ms.push(ms); for (const k of ['p1Ms', 'p2Ms', 'p3Ms']) into[k].push(c.stats[k]); into.mid = c.stats.mid; into.far = c.stats.far; } } };
      const R: any = {}, sb = c.shadowBatch, M = ['old', 'full', 'new']; /* full: the same people without the shared shadow bodies */ for (const m of M) R[m] = { ms: [], p1Ms: [], p2Ms: [], p3Ms: [] };
      for (let k = 0; k < 6; k++) for (const m of k % 2 ? [...M].reverse() : M) { c.bakedOn = m !== 'old'; c.shadowBatch = m === 'new' ? sb : null; run(20); run(100, R[m]); await new Promise((q) => setTimeout(q, 50)); }
      for (const m of M) { out[m] = { mid: R[m].mid, far: R[m].far }; for (const k of ['ms', 'p1Ms', 'p2Ms', 'p3Ms']) { const v = R[m][k].sort((a: number, b: number) => a - b); out[m][k] = { median: +v[v.length >> 1].toFixed(3), mean: +(v.reduce((a: number, b: number) => a + b, 0) / v.length).toFixed(3), p95: +v[Math.floor(v.length * 0.95)].toFixed(3), n: v.length }; } }
      const im = c.atlas.image, tex = (t: any) => (t?.mipmaps ?? []).reduce((n: number, l: any) => n + l.data.byteLength, 0), geo = (b: any) => { if (!b) return 0; const seen = new Set(); let n = b.geometry.index?.array.byteLength ?? 0; for (const at of Object.values(b.geometry.attributes) as any[]) { const a = at.data?.array ?? at.array; if (a && !seen.has(a.buffer)) { seen.add(a.buffer); n += a.byteLength; } } return n; };
      out.memoryMB = { walks: +(im.width * im.height * 8 / 1048576).toFixed(1), walksUsed: +(c.stats.atlasFrames * 23 * 3 * 8 / 1048576).toFixed(1), pictures: +(tex(c.pool.texture) / 1048576).toFixed(1), meshes: +(geo(c.batch) / 1048576).toFixed(1), shadowMeshes: +(geo(sb) / 1048576).toFixed(2), templates: +(c.stats.templateGeoKB / 1024).toFixed(1) }; out.pool = { people: c.pool.people.length, jobs: c.pool.people.filter((p: any) => p.job).length, templates: c.plan.length, templateMs: c.stats.templateMs, joinMaxMs: c.stats.poolJoinMaxMs };
      return out;
    });
    console.log(quality, 'CPU', JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(out, `${quality}_cpu.json`), JSON.stringify(r)); await browser.close(); process.exit(0);
  }
  // the crowd updates long before the street is drawn (software GL: ~1.5 min of black on High while programs link), so the
  // counts and the shot clock start only once the middle of the page has a picture
  for (let k = 0; k < 120; k++) {
    if (wgpu) break; // the canvas is never presented there: judge its shots by eye
    const lit = await page.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = new OffscreenCanvas(40, 20), x = c.getContext('2d')!; x.drawImage(im, 0, 0, 40, 20); const d = x.getImageData(0, 0, 40, 20).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 90) n++; return n / 800; }, (await page.screenshot()).toString('base64'));
    if (lit > 0.5) break;
    await page.waitForTimeout(2000);
  }
  console.log(quality, 'street drawn', el());
  await page.evaluate(() => { const r = (window as any).__rec; r.t0 = performance.now(); r.updates = 0; r.by = {}; r.bad = []; r.cpu = []; });
  const snap = async (f: string) => { if (wgpu) fs.writeFileSync(f, Buffer.from(await page.evaluate(() => (window as any).__wgpu.readCanvas()), 'base64')); else await page.screenshot({ path: f }); };
  const gpuReport = async () => { if (!wgpu) return; const r = await page.evaluate(() => { const w = (window as any).__wgpu; return { errors: w.errorCount, first: w.errors.slice(0, 4), failed: w.failed.map((f: any) => `${f.label}: ${f.message.slice(0, 260)}`), lost: w.lost, stage: w.interStage }; }); console.log('WEBGPU', JSON.stringify(r)); };
  if (film) {
    await page.waitForFunction(() => { const c = (window as any).__crowd; if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 100, timeout: 2700000 });
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} #app > canvas:first-of-type{visibility:visible!important}' });
    console.log('film', el()); await page.evaluate(() => (window as any).__clock.hold());
    const step = () => page.evaluate((ms) => (window as any).__clock.step(ms), 1000 / FPS), n = Math.round(film * FPS), trk: any[] = [];
    for (let k = -FPS * 2; k < n; k++) { // (two seconds first: near bodies are built, eyes and heads settle)
      await step(); if (k < 0) { await page.waitForTimeout(60); continue; }
      await page.screenshot({ path: path.join(out, `f${String(k).padStart(4, '0')}.png`), timeout: 600000 });
      trk.push(await page.evaluate(() => { const c = (window as any).__crowd, r: any[] = []; for (const [id, s] of c.agents) { if (!(s.d <= 45)) continue; const a = [s.lastX, s.lastZ]; c.sphere.center.set(a[0], (s.y ?? 0) + 0.9, a[1]); if (c.frustum.intersectsSphere(c.sphere)) r.push([id, s.near ? 1 : 0, +a[0].toFixed(3), +a[1].toFixed(3), +s.d.toFixed(1), s.tpl, +(s.phase ?? -1).toFixed?.(3)]); } return r; }));
      if (k % 48 === 0) console.log('frame', k, el());
    }
    fs.writeFileSync(path.join(out, 'track.json'), JSON.stringify(trk)); console.log('filmed', n, el()); console.log(logs.filter((l) => !/GL Driver|deprec|renamed|removed/.test(l)).slice(0, 8).join('\n')); await browser.close(); process.exit(0);
  }
  // --acts: the real game's street held still, and four of its people directed: near and at 20-30 m, one knocked down running and one
  // walking; a near one looks at the camera and away. The crowd's clock is stepped by hand (1/30 s), a picture at each listed moment
  // --people i,j,...: these people of the pool on the pavement, as full bodies, four a picture at 3 m and two a picture at 1.5 m, in day shade: the hour is
  // the first of those tried at which something stands between the sun and all of them (rays to the sun through the scene)
  if (args.includes('--people')) {
    const ids = arg('people', '').split(',').map(Number);
    await page.waitForFunction(() => { const c = (window as any).__crowd; c.beginPlay?.(); if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 100, timeout: 2700000 });
    const said = await page.evaluate(async () => {
      const w = window as any, T = w.__T74, c = w.__crowd, sa = Object.getPrototypeOf(c).setAgents; let list: any[] = [];
      c.setAgents = (l: any[]) => { list = l.map((a) => ({ ...a })); return sa.call(c, l); }; for (let k = 0; k < 600 && !list.length; k++) await new Promise((q) => setTimeout(q, 50));
      const e = c.camera.matrixWorld.elements, n = Math.hypot(e[8], e[10]), F = [-e[8] / n, -e[10] / n], R = [-F[1], F[0]], P = [e[12], e[14]], face = Math.atan2(-F[0], -F[1]) + c.yawOff, base = list.find((a) => /commuter|shopper/.test(a.archetype)) ?? list[0], keep = list.filter((a) => Math.hypot(a.x - P[0], a.z - P[1]) > 16);
      // the hour
      const g0 = (x: number, z: number) => { const g = c.getGround()?.(x, z, 1); return typeof g === 'number' ? g : g?.y ?? base.y; }, V = c.camera.position.constructor, at = (d: number, s: number) => [P[0] + F[0] * d + R[0] * s, P[1] + F[1] * d + R[1] * s];
      const solid: any[] = []; T.scene.traverseVisible((o: any) => { if (o.isMesh && !o.isSkinnedMesh && o.castShadow) solid.push(o); });
      const shut = (x: number, y: number, z: number, d: any) => solid.some((o) => { // (own test: the game's page has no Raycaster to lend)
        const g = o.geometry, pos = g?.attributes?.position; if (!pos || o.isInstancedMesh || o.isBatchedMesh) return false; if (!g.boundingSphere) g.computeBoundingSphere(); const inv = o.matrixWorld.clone().invert(), a = new V(x, y, z).applyMatrix4(inv), b = new V(x + d.x * 250, y + d.y * 250, z + d.z * 250).applyMatrix4(inv).sub(a), S = g.boundingSphere, t0 = Math.max(0, Math.min(1, S.center.clone().sub(a).dot(b) / b.lengthSq())); if (a.clone().addScaledVector(b, t0).distanceTo(S.center) > S.radius) return false;
        const I = g.index, N = I ? I.count : pos.count, v = (k: number) => { const q = I ? I.getX(k) : k; return [pos.getX(q) - a.x, pos.getY(q) - a.y, pos.getZ(q) - a.z]; };
        for (let k = 0; k + 2 < N; k += 3) { const A = v(k), B = v(k + 1), C = v(k + 2), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], h = [b.y * e2[2] - b.z * e2[1], b.z * e2[0] - b.x * e2[2], b.x * e2[1] - b.y * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(det) < 1e-12) continue;
          const u = -(A[0] * h[0] + A[1] * h[1] + A[2] * h[2]) / det; if (u < 0 || u > 1) continue; const q = [-A[1] * e1[2] + A[2] * e1[1], -A[2] * e1[0] + A[0] * e1[2], -A[0] * e1[1] + A[1] * e1[0]], w1 = (b.x * q[0] + b.y * q[1] + b.z * q[2]) / det; if (w1 < 0 || u + w1 > 1) continue; const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (t > 0.003 && t < 1) return true; } return false; });
      let hour = -1; const tried: string[] = [];
      for (const h of [14, 15, 16, 13, 12, 11, 10, 17]) { T.setTime(`${h}:00`); await new Promise((q) => setTimeout(q, 1500)); const d = T.atmosphere.sunDir, k = [[3, -1.6], [3, 1.6], [3, 0], [1.5, 0]].filter(([a, b]) => { const [x, z] = at(a, b); return shut(x, g0(x, z) + 1.5, z, d); }).length; tried.push(`${h}:${k}/4`); if (k === 4) { hour = h; break; } }
      T.freeze(true); c.setAgents = () => {}; for (const q of document.body.querySelectorAll('*')) if (!q.querySelector('canvas') && q.tagName !== 'CANVAS' && q.tagName !== 'SCRIPT') (q as HTMLElement).style.visibility = 'hidden';
      let cast: any[] = [];
      w.__set = (some: number[], d: number, wide: number, id0: number, turn = 0) => { cast = some.map((i, k) => { const pi = c.pool.people.findIndex((p: any) => p.i === i), tpl = [...c.poolIdx].find(([, v]: any) => v === pi)?.[0], who = c.pool.people[pi], [x, z] = at(d, (k - (some.length - 1) / 2) * wide); return { a: { ...base, id: id0 + k, variant: 7919 * (id0 + k), archetype: who?.archetype ?? base.archetype, x, z, y: g0(x, z), yaw: face + turn + (k % 2 ? -0.35 : 0.35) * (turn ? 0.3 : 1), speed: 0, state: 'idle', carry: '', umbrella: !!w.__umb?.includes(i), lookX: NaN, lookZ: NaN, pose: undefined }, tpl }; });
        // first far away, so that they are who we say before their full body is asked for
        const far = cast.map(({ a }) => ({ ...a, x: a.x + F[0] * 40, z: a.z + F[1] * 40 })); c.lastT = performance.now() - 33; sa.call(c, [...keep, ...far]); for (const { a, tpl } of cast) { const st = c.agents.get(a.id); if (st && tpl !== undefined) st.want = st.tpl = tpl; } };
      w.__go = (secs: number) => { for (let k = 0; k < Math.max(1, Math.round(secs * 30)); k++) { c.lastT = performance.now() - 1000 / 30; sa.call(c, [...keep, ...cast.map((q) => q.a)]); } return cast.map(({ a, tpl }) => { const s = c.agents.get(a.id); return [c.personOf(s.want)?.i, tpl === undefined ? 'not in the plan' : s.near && !s.pending && !s.upgrading ? 'full' : 'waiting']; }); };
      return { hour, tried, solid: solid.length };
    });
    console.log(quality, 'shade', JSON.stringify(said));
    await page.evaluate((u) => { (window as any).__umb = u; }, arg('umbrella', '').split(',').filter(Boolean).map(Number)); // (--umbrella i,j: these hold one open)
    const round = args.includes('--round'), rows: [string, number[], number, number, number?][] = []; // (--round: five a picture at 4.6 m, from behind, from the side and from the front)
    if (round) for (const [n, turn] of [['back', Math.PI], ['side', Math.PI / 2], ['front', 0.001]] as const) { const ref = arg('ref', ''), w = ref ? 4 : 5; for (let k = 0; k < ids.length; k += w) rows.push([`${n}_${k / w}`, [...ids.slice(k, k + w), ...(ref ? [+ref] : [])], 4.6, 0.8, turn]); } // (--ref i: that person stands last in every row, to measure by)
    else for (let k = 0; k < ids.length; k += 4) rows.push([`3m_${k / 4}`, ids.slice(k, k + 4), 3, 0.8]); if (!round) for (let k = 0; k < ids.length; k += 2) rows.push([`1m5_${k / 2}`, ids.slice(k, k + 2), 1.5, 0.62]);
    let id0 = 910000; for (const [name, some, d, wide, turn = 0] of rows) {
      await page.evaluate(([s, dd, ww, i, t]) => (window as any).__set(s, dd, ww, i, t), [some, d, wide, id0, turn] as const); id0 += 10; let st: any = null;
      for (let k = 0; k < 480; k++) { st = await page.evaluate(() => (window as any).__go(1 / 30)); if (k > 8 && st.every((q: any) => q[1] !== 'waiting')) break; await page.waitForTimeout(250); }
      await page.evaluate(() => (window as any).__go(0.7)); const f0 = await page.evaluate(() => (window as any).__T74.drawnFrames); await page.waitForFunction((q) => (window as any).__T74.drawnFrames >= q, f0 + 3, { polling: 100, timeout: 600000 }); await snap(path.join(out, `${quality}_${name}.png`)); console.log(name, JSON.stringify(st), el());
    }
    console.log(logs.filter((l) => !/GL Driver|deprec|renamed|removed/.test(l)).slice(0, 8).join('\n')); await browser.close(); process.exit(0);
  }
  // --line acts | jobs: a frozen street with a row of people doing each thing 5.5 m from the camera and again 13 m away, or with everyone who has a job; pictures half a second apart
  if (args.includes('--line')) {
    const what = arg('line', 'acts');
    await page.waitForFunction(() => { const c = (window as any).__crowd; if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 100, timeout: 2700000 });
    const who = await page.evaluate(async (what) => {
      const w = window as any, T = w.__T74, c = w.__crowd, sa = Object.getPrototypeOf(c).setAgents; let list: any[] = [];
      c.setAgents = (l: any[]) => { list = l.map((a) => ({ ...a })); return sa.call(c, l); }; for (let k = 0; k < 600 && !list.length; k++) await new Promise((q) => setTimeout(q, 50));
      T.freeze(true); c.setAgents = () => {}; for (const e of document.body.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT') (e as HTMLElement).style.visibility = 'hidden';
      const e = c.camera.matrixWorld.elements, n = Math.hypot(e[8], e[10]), F = [-e[8] / n, -e[10] / n], R = [-F[1], F[0]], P = [e[12], e[14]], face = Math.atan2(-F[0], -F[1]) + c.yawOff, cast: any[] = [], base = list.find((a) => /commuter|shopper/.test(a.archetype)) ?? list[0];
      const put = (d: number, s: number, o: any) => { const x = P[0] + F[0] * d + R[0] * s, z = P[1] + F[1] * d + R[1] * s, g = c.getGround()?.(x, z, 1); cast.push({ ...base, id: 900000 + cast.length, variant: 7919 * (cast.length + 3), x, z, y: typeof g === 'number' ? g : g?.y ?? base.y, yaw: face + 0.5, speed: 0, state: 'idle', carry: '', umbrella: false, lookX: NaN, lookZ: NaN, pose: undefined, ...o }); };
      const ACTS: any[] = [{ umbrella: true }, { umbrella: true, speed: 1.3, state: 'walk' }, { state: 'act:smoke' }, { state: 'walk', speed: 1.2, carry: 'coffee' }, { state: 'walk', speed: 1.2, carry: 'frank' }, { state: 'act:talk' }, { state: 'hail' }, { state: 'act:pickUp' }];
      if (what === 'jobs') { c.pool.people.filter((p: any) => p.job).forEach((p: any, k: number) => put(k < 9 ? 6.5 : 10.5, k < 9 ? (k - 4) * 0.85 : (k - 14.5) * 1.05, { archetype: p.job })); }
      else for (const [d, w1] of [[5.5, 0.95], [13, 1.9]]) ACTS.forEach((o, k) => put(d, (k - 3.5) * w1, o));
      const keep = list.filter((a) => Math.hypot(a.x - P[0], a.z - P[1]) > 20); w.__line = { step: (secs: number) => { for (let k = 0; k < Math.round(secs * 30); k++) { c.lastT = performance.now() - 1000 / 30; sa.call(c, [...keep, ...cast]); } } }; w.__line.step(0.1);
      return cast.map((a) => ({ id: a.id, arch: a.archetype, state: a.state, person: c.personOf(c.agents.get(a.id).tpl)?.i, job: c.personOf(c.agents.get(a.id).tpl)?.job }));
    }, what);
    console.log(what, JSON.stringify(who));
    for (let k = 0; k < 240; k++) { const n = await page.evaluate(() => { const w = window as any, c = w.__crowd; w.__line.step(1 / 30); return [...c.agents.values()].filter((s: any) => s.pending).length; }); if (!n && k > 20) break; await page.waitForTimeout(250); }
    for (let k = 0; k < 6; k++) { await page.evaluate(() => (window as any).__line.step(0.4)); const f0 = await page.evaluate(() => (window as any).__T74.drawnFrames); await page.waitForFunction((q) => (window as any).__T74.drawnFrames >= q, f0 + 2, { polling: 100, timeout: 600000 }); await snap(path.join(out, `${quality}_${what}${k}.png`)); console.log(what, k, el()); if (what === 'jobs' && k === 1) break; }
    console.log(await page.evaluate(() => JSON.stringify((window as any).__crowd.stats))); console.log(logs.filter((l) => !/GL Driver|deprec|renamed|removed/.test(l)).slice(0, 8).join('\n')); await browser.close(); process.exit(0);
  }
  if (args.includes('--acts')) {
    await page.waitForFunction(() => { const c = (window as any).__crowd; if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 100, timeout: 500000 });
    const info = await page.evaluate(async () => {
      const w = window as any, T = w.__T74, c = w.__crowd, sa = Object.getPrototypeOf(c).setAgents; let list: any[] = [];
      c.setAgents = (l: any[]) => { list = l.map((a) => ({ ...a })); return sa.call(c, l); }; for (let k = 0; k < 600 && !list.length; k++) await new Promise((q) => setTimeout(q, 50));
      T.freeze(true); for (const e of document.body.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT') (e as HTMLElement).style.visibility = 'hidden';
      const cam = c.camera, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], n = Math.hypot(fx, fz), F = [fx / n, fz / n], R = [-F[1], F[0]], P = [e[12], e[14]], at = (d: number, s: number) => [P[0] + F[0] * d + R[0] * s, P[1] + F[1] * d + R[1] * s];
      // our people: walkers of the pool, one of them holding something; everyone else within 14 m of the camera steps out of the picture
      const pool = list.filter((a) => c.agents.get(a.id) && c.personOf(c.agents.get(a.id).tpl) && /walk/.test(a.state)), cast = pool.slice(0, 5), gy = (x: number, z: number) => { const g = c.getGround()?.(x, z, 1); return typeof g === 'number' ? g : g?.y ?? g?.[0] ?? pool[0].y; }; const keep = list.filter((a) => !cast.includes(a) && Math.hypot(a.x - P[0], a.z - P[1]) > 34);
      const side = Math.atan2(R[0], R[1]) + c.yawOff, toCam = Math.atan2(-F[0], -F[1]) + c.yawOff, put = (a: any, d: number, s: number, yaw: number, sp: number) => { const [x, z] = at(d, s); Object.assign(a, { x, z, y: gy(x, z), yaw, speed: sp, state: sp > 2.4 ? 'flee' : sp ? 'walk' : 'idle', lookX: NaN, lookZ: NaN }); };
      const D = (w.__dir = { cast, list: [...keep, ...cast], t: 0, step: (secs: number) => { for (let k = 0; k < Math.round(secs * 30); k++) { D.t += 1 / 30; const t = D.t; cast.forEach((a: any, i: number) => { if (i === 4) { a.state = 'idle'; a.speed = 0; const on = t > 1.5 && t < 4; a.lookX = on ? P[0] : NaN; a.lookZ = on ? P[1] : NaN; return; } const run = i % 2 === 0, v0 = run ? 3.6 : 1.3, v = t < 1 ? v0 : v0 * Math.max(0, 1 - (t - 1) / 0.6) * (run ? 1 : 0); a.x += R[0] * v / 30; a.z += R[1] * v / 30; a.y = gy(a.x, a.z); a.speed = t < 1 ? v0 : t > 8 ? 0 : v; a.state = t < 1 ? (run ? 'flee' : 'walk') : t < 5 ? 'down' : t < 7.4 ? 'getUp' : 'idle'; }); c.lastT = performance.now() - 1000 / 30; sa.call(c, D.list); } } });
      put(cast[0], 7, -5.4, side, 3.6); put(cast[1], 7.5, 0.2, side, 1.3); put(cast[2], 22, -9, side, 3.6); put(cast[3], 22, 1, side, 1.3); put(cast[4], 5, 3.1, toCam + 0.9, 0);
      c.setAgents = () => {}; w.__at0 = () => { put(cast[0], 7, -5.4, side, 3.6); put(cast[1], 7.5, 0.2, side, 1.3); put(cast[2], 22, -9, side, 3.6); put(cast[3], 22, 1, side, 1.3); D.t = 0; };
      return cast.map((a: any) => ({ id: a.id, person: c.personOf(c.agents.get(a.id).tpl)?.i }));
    });
    // the near bodies are built by the worker: hold the start until they stand there
    for (let k = 0; k < 400; k++) { const n = await page.evaluate(() => { const w = window as any, c = w.__crowd; w.__at0(); w.__dir.step(1 / 30); return [0, 1, 4].filter((i) => c.agents.get(w.__dir.cast[i].id)?.near).length; }); if (n === 3) break; await page.waitForTimeout(250); }
    await page.evaluate(() => { (window as any).__at0(); });
    const F = async (n: number) => { const f0 = await page.evaluate(() => (window as any).__T74.drawnFrames); await page.waitForFunction((k) => (window as any).__T74.drawnFrames >= k, f0 + n, { polling: 100, timeout: 600000 }); };
    console.log('cast', JSON.stringify(info), el()); let t = 0; const log: any[] = [];
    for (const at of [0.9, 1.2, 1.5, 1.9, 3, 5.4, 6.2, 7.2, 8.2]) { log.push(await page.evaluate((d) => { const w = window as any, c = w.__crowd; w.__dir.step(d); return { t: +w.__dir.t.toFixed(2), who: w.__dir.cast.map((a: any) => { const s = c.agents.get(a.id); return [s.near ? 'near' : 'mid', s.near ? s.near.animator.playing('full') : c.templates[s.tpl].clips[s.clip]?.name, !!s.dropped, s.gaze ?? 0]; }) }; }, at - t)); t = at; await F(3); await page.screenshot({ path: path.join(out, `${quality}_act_${at.toFixed(1)}.png`) }); console.log(JSON.stringify(log[log.length - 1])); }
    console.log(logs.filter((l) => !/GL Driver|deprec|renamed|removed/.test(l)).slice(0, 8).join('\n')); await browser.close(); process.exit(0);
  }
  // --sit: one picture of somebody on each height of seat near the camera, from the front side at a sitting player's eye level; and how high their heads are
  if (args.includes('--sit')) {
    await page.evaluate(() => { const c = (window as any).__crowd, k = c.setAgents.bind(c); c.beginPlay?.(); c.setAgents = (l: any[]) => { (window as any).__all = l.map((a) => ({ ...a })); k(l); }; const t = setInterval(() => { if (c.toBuild.length) c.buildTemplates(4); c.joinPool?.(); if (c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size) clearInterval(t); }, 200); });
    const here = () => page.evaluate(() => { const c = (window as any).__crowd, R = 16; return ((window as any).__all ?? []).filter((a: any) => a.pose === 'sit' && Math.hypot(a.x - c.cp.x, a.z - c.cp.z) < R && Math.abs(a.y - c.cp.y) < 2.6).map((a: any) => ({ id: a.id, x: a.x, y: a.y, z: a.z, yaw: a.yaw + c.yawOff, top: a.sitting?.top ?? a.y + (a.seat ?? 0.46), floor: a.sitting?.floor ?? a.y, table: a.sitting?.table, seat: a.sitting ? a.sitting.top - a.sitting.floor : a.seat ?? 0.46, arch: a.archetype, d: Math.hypot(a.x - c.cp.x, a.z - c.cp.z) })); });
    await page.waitForFunction(() => { const c = (window as any).__crowd; return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size; }, null, { polling: 1000, timeout: 2400000 });
    // (people walk to a park bench: give them time)
    for (let k = 0; k < 40 && !(await here()).length; k++) await page.waitForTimeout(5000);
    const all = await here(); console.log(quality, 'seated within 16 m', all.length, JSON.stringify(all.map((a: any) => [a.arch.replace('npc.occupant.', ''), +a.seat.toFixed(2), a.table === undefined ? '' : `table ${(a.table - a.top).toFixed(2)}`, +a.d.toFixed(1)])));
    const kinds = new Map<string, any>(); for (const a of all.sort((x: any, y: any) => x.d - y.d)) { const k = `${a.seat.toFixed(1)}${a.table === undefined ? '' : 't'}`; if (!kinds.has(k)) kinds.set(k, a); }
    const draw = (n: number) => page.evaluate((k) => { const T = (window as any).__T74, f = T.drawnFrames; return new Promise<void>((r) => { const g = () => (T.drawnFrames >= f + k ? r() : setTimeout(g, 200)); g(); }); }, n);
    await page.addStyleTag({ content: 'body *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' });
    // (then the faces of up to six of them from the front, close: does anyone read as a teenager?)
    const views: [string, any, string, number][] = [...[...kinds].flatMap(([k, a]) => [[k, a, 'a', 0.75], [k, a, 'b', 1.9]] as [string, any, string, number][]), ...all.slice(0, 6).map((a: any, i: number) => [`face${i}`, a, 'f', 0.12] as [string, any, string, number])];
    for (const [k, a, n, side] of views) {
      // (at a counter the front is the counter: from the side and from behind the shoulder)
      const face = n === 'f', turn = a.yaw + (a.seat > 0.66 && !face ? side + 0.4 : side), D = face ? 1.25 : 2.3, x = a.x + Math.sin(turn) * D, z = a.z + Math.cos(turn) * D, yaw = Math.atan2(x - a.x, z - a.z) * 180 / Math.PI;
      await page.evaluate(([X, Y, Z, W, P]) => (window as any).__T74.setCamera(X, Y, Z, W, P), [x, a.top + (face ? 0.78 : 0.9), z, yaw, face ? -4 : -8]); await draw(5);
      // near bodies come from the worker
      await page.waitForFunction((id) => { const st = (window as any).__crowd.agents.get(id); return !st || (st.near && !st.pending); }, a.id, { polling: 500, timeout: 120000 }).catch(() => console.log('no full body', a.arch)); await draw(4);
      const h = await page.evaluate(([id, top]) => { const st = (window as any).__crowd.agents.get(id), n = st?.near; if (!n) return null; const p = (j: string) => n.jointWorld(j).y - top; return { head: +(p('Head') + 0.16).toFixed(2), hips: +((p('thigh_l') + p('thigh_r')) / 2).toFixed(2), hand: +p('hand_r').toFixed(2), action: st.nearAction, seed: st.seed, age: Math.round(n.appearance.age), tall: +n.appearance.stature.toFixed(2), hair: n.appearance.hair.style }; }, [a.id, a.top] as const);
      console.log(quality, `seat ${k}`, n, a.arch, JSON.stringify(h)); await page.screenshot({ path: path.join(out, `${quality}_seat_${k}_${n}.png`), timeout: 300000 });
    }
    for (const l of [...new Set(logs)].slice(0, 8)) console.log(l); await browser.close(); process.exit(0);
  }
  if (args.includes('--ab')) {
    await page.evaluate(() => { const c = (window as any).__crowd; c.beginPlay?.(); const t = setInterval(() => { if (c.toBuild.length) c.buildTemplates(4); else clearInterval(t); }, 200); });
    // (WebGPU here draws a frame every 10 s or so: the bodies are asked for between frames, not only once a frame)
    if (wgpu) await page.evaluate(() => { const c = (window as any).__crowd, t = setInterval(() => { if (c.toBuild.length) c.buildTemplates(6); else clearInterval(t); }, 100); });
    // (people of the pool join one a frame, and a frame here takes seconds)
    await page.evaluate(() => { const c = (window as any).__crowd, t = setInterval(() => { if (c.poolIdx.size && c.stats.bakedReady >= c.poolIdx.size) clearInterval(t); // (joinPool frees the old bodies after this)
      else c.joinPool?.(); }, 100); });
    // (the template bodies the pool replaces go one a frame too)
    if (args.includes('--newonly')) await page.waitForFunction(() => { const c = (window as any).__crowd; if (c.oldFreed >= c.poolIdx.size) return true; c.joinPool(); return false; }, null, { polling: 100, timeout: 2700000 });
    // the same frozen street twice: old mid bodies, baked ones (not with ?crowdbake=0). The near limit is 0, so everyone is a mid body
    await page.waitForFunction(() => { const c = (window as any).__crowd; return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 1000, timeout: 2400000 });
    // what the people cost in graphics memory: the walk table, their pictures, their bodies
    console.log(quality, 'memory MB', JSON.stringify(await page.evaluate(() => { const c = (window as any).__crowd, mb = (n: number) => +(n / 1048576).toFixed(1), geo = (g: any) => (g ? [...Object.values(g.attributes), g.index].reduce((t: number, a: any) => t + (a?.array?.byteLength ?? 0), 0) : 0) as number;
      const o = { people: c.poolIdx.size, walks: mb(c.atlas.image.width * c.atlas.image.height * 8), pictures: mb((c.pool?.texture?.mipmaps ?? []).reduce((t: number, m: any) => t + m.data.byteLength, 0)), bodies: mb(geo(c.batch?.geometry)) }; return { ...o, all: +(o.walks + o.pictures + o.bodies).toFixed(1) }; })));
    // WebGPU: every pipeline asked for has been built (an object whose pipeline is pending draws nothing)
    if (wgpu) await page.waitForFunction(() => { const w = (window as any).__wgpu; return performance.now() > 60000 && w.async.every((a: any) => a[2] !== -1); }, null, { polling: 1000, timeout: 240000 }).catch(() => console.log('pipelines still pending'));
    await page.evaluate(() => { const T = (window as any).__T74, c = (window as any).__crowd; T.freeze(true); c.frozen = true; c.q = { ...c.q, near: +(new URLSearchParams(location.search).get('abnear') ?? 0) }; for (const e of document.body.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT') (e as HTMLElement).style.visibility = 'hidden'; });
    const frames = async (n: number) => { const f0 = await page.evaluate(() => (window as any).__T74.drawnFrames); await page.waitForFunction((k) => (window as any).__T74.drawnFrames >= k, f0 + n, { polling: 200, timeout: 600000 }); };
    // --settle n: frames drawn before the first picture (WebGPU draws few by then: parts of the city may still be arriving)
    if (args.includes('--settle')) { await page.evaluate(() => { const c = (window as any).__crowd; c.bakedOn = c.batchOn = c.shadowOn = true; }); await frames(+arg('settle', '0')); console.log('settled', el(), await page.evaluate(() => (window as any).__T74.drawnFrames), 'frames'); }
    const info: any = {};
    // --ab3: also the baked bodies as one instanced draw each (?crowdbatch=both), to compare with the batch
    // --cam2 x,z,yaw: the same moment from a second place
    const cams = ['', ...(args.includes('--cam2') ? ['b'] : [])];
    for (const cm of cams) { if (cm) { await page.evaluate((v) => { const c = (window as any).__crowd, [x, z, yaw] = v.split(',').map(Number); (window as any).__T74.setCamera(x, c.cp.y, z, yaw, -3); }, arg('cam2', '')); await frames(wgpu ? 3 : 6); }
    for (const which of args.includes('--newonly') ? ['new'] : args.includes('--shadowab') ? ['full', 'new'] : args.includes('--ab3') ? ['old', 'each', 'new'] : ['old', 'new']) {
      await page.evaluate((w) => { const c = (window as any).__crowd; c.bakedOn = w !== 'old'; c.batchOn = w === 'new' || w === 'full'; c.shadowOn = w !== 'full'; }, which); await frames(wgpu ? 3 : 8);
      // a black read-back is a frame that has not been drawn yet (WebGPU), not a result
      const shot = path.join(out, `${quality}_${which}${cm}.png`); let dark = 0; for (; dark < 15; dark++) { await snap(shot); const lit = await page.evaluate(async (b) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(40, 20), x = c.getContext('2d')!; x.drawImage(im, 0, 0, 40, 20); const d = x.getImageData(0, 0, 40, 20).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n / 800; }, fs.readFileSync(shot).toString('base64')); if (lit > 0.5) break; await frames(1); }
      if (dark) console.log(quality, which + cm, dark < 15 ? `picture after ${dark} dark read-backs` : 'STILL DARK: no picture');
      // (one frame can hold a probe or a shadow map that is only redrawn now and then: the scene's draws are taken over several)
      const D: number[] = [], TR: number[] = []; for (let k = 0; k < (wgpu ? 2 : 7); k++) { await frames(1); const [d, t] = await page.evaluate(() => { const r = (window as any).__T74.renderer.info.render; return [r.drawCalls, r.triangles]; }); D.push(d); TR.push(t); }
      info[which + cm] = await page.evaluate(() => { const c = (window as any).__crowd, i = (window as any).__T74.renderer.info.render, P: any[] = []; for (const [id, s] of c.agents) { if (!(s.d <= 45)) continue; const T = c.templates[s.tpl], a = [s.lastX, s.lastZ]; c.sphere.center.set(a[0], (s.y ?? 0) + 0.9, a[1]); if (!c.frustum.intersectsSphere(c.sphere)) continue; const top = c.sphere.center.clone().setY((s.y ?? 0) + 1.85).project(c.camera), bot = c.sphere.center.clone().setY(s.y ?? 0).project(c.camera); P.push({ id, wx: +a[0].toFixed(2), wz: +a[1].toFixed(2), d: +s.d.toFixed(1), x: (top.x + 1) / 2, y0: (1 - top.y) / 2, y1: (1 - bot.y) / 2, act: s.nearAction ?? null, body: s.near ? 'near' : s.pending ? 'waiting' : 'mid', clips: s.near?.animator.actions.map((q: any) => `${q.name}:${q.w.toFixed(1)}`).join(' '), doing: s.clip ?? s.hold ?? null, baked: !!T?.baked, seed: c.personOf(s.tpl)?.seed ?? null, state: s.kState, speed: s.kBand, arch: (window as any).__rec.arch?.get(id) ?? '', kind: T?.kind }); } return { people: P.sort((a, b) => a.d - b.d), draws: i.drawCalls, tris: i.triangles, crowd: { ...c.stats }, pool: c.poolIdx.size }; });
      info[which + cm].drawsSeen = [...D]; info[which + cm].trisSeen = [...TR]; TR.sort((a, b) => a - b); info[which + cm].trisMedian = TR[TR.length >> 1]; D.sort((a, b) => a - b); info[which + cm].drawsMedian = D[D.length >> 1];
      // twins: two copies of one person, or two people with one face, within 25 m of each other among everyone on the street
      info[which + cm].twins = await page.evaluate(() => { const c = (window as any).__crowd, L: any[] = []; for (const [id, st] of c.agents) { const p = [st.lastX, st.lastZ], who = c.personOf(st.tpl); if (p && who && st.d < 170) { c.sphere.center.set(p[0], (st.y ?? 0) + 0.9, p[1]); L.push({ x: p[0], z: p[1], i: who.i, h: who.headId, v: st.d < 60 && c.frustum.intersectsSphere(c.sphere), a: (window as any).__rec.arch?.get(id) }); } } let same = 0, face = 0, near = Infinity, seenSame = 0, seenFace = 0; const pairs: any[] = []; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const d = Math.hypot(L[a].x - L[b].x, L[a].z - L[b].z); if (L[a].i === L[b].i) { near = Math.min(near, d); if (d < 25) { same++; if (L[a].v && L[b].v) seenSame++; pairs.push([+d.toFixed(1), L[a].i, L[a].a, L[b].a]); } } else if (L[a].h && L[a].h === L[b].h && d < 25) { face++; if (L[a].v && L[b].v) seenFace++; } } return { people: L.length, different: new Set(L.map((q) => q.i)).size, same, face, inOnePicture: [seenSame, seenFace], nearest: +near.toFixed(1), parted: c.stats.parted, worst: pairs.sort((p, q) => p[0] - q[0]).slice(0, 12) }; }); if (which === 'new') console.log(quality, 'twins within 25 m', JSON.stringify(info[which + cm].twins));
      console.log(quality, which + cm, 'draws (median)', D[D.length >> 1], JSON.stringify(D), 'tris (median)', TR[TR.length >> 1], JSON.stringify(TR.map((t) => +(t / 1e6).toFixed(2))), 'shadow bodies', info[which + cm].crowd.shadowShapes, info[which + cm].crowd.shadowTris, 'crowd mid', info[which + cm].crowd.mid, 'instDraws', info[which + cm].crowd.instDraws, 'midTris', info[which + cm].crowd.midTris, 'shadowDraws', info[which + cm].crowd.shadowDraws, 'shapes', info[which + cm].crowd.batchShapes, 'cpu', info[which + cm].crowd.cpuMs.toFixed(2));
    }
      // nobody goes missing: the same moment without the crowd. Whoever changes the picture with the old bodies must change it with the new ones
      if (args.includes('--ab') && !args.includes('--newonly')) {
        await page.evaluate(() => { (window as any).__T74.scene.traverse((o: any) => { if (o.userData?.crowd) { o.visible = false; (window as any).__hid = o; } }); }); await frames(wgpu ? 3 : 8); await snap(path.join(out, `${quality}_none${cm}.png`));
        await page.evaluate(() => { (window as any).__hid.visible = true; });
        const names = args.includes('--shadowab') ? ['full', 'new'] : ['old', 'new'], b64 = (n: string) => fs.readFileSync(path.join(out, `${quality}_${n}${cm}.png`)).toString('base64');
        const gone = await page.evaluate(async ([none, a, b, people]: any) => {
          const px = async (s: string) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d')!; x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); };
          const [N, A, B] = [await px(none), await px(a), await px(b)], share = (I: ImageData, p: any) => { const h = (p.y1 - p.y0) * N.height, cx = p.x * N.width, x0 = Math.max(0, Math.round(cx - h * 0.1)), x1 = Math.min(N.width, Math.round(cx + h * 0.1) + 1), y0 = Math.max(0, Math.round(p.y0 * N.height)), y1 = Math.min(N.height, Math.round(p.y1 * N.height)); let n = 0, t = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * N.width + x) * 4; t++; if (Math.abs(I.data[k] - N.data[k]) + Math.abs(I.data[k + 1] - N.data[k + 1]) + Math.abs(I.data[k + 2] - N.data[k + 2]) > 24) n++; } return t ? n / t : 0; };
          const seen = people.filter((p: any) => p.x > 0.01 && p.x < 0.99).map((p: any) => ({ id: p.id, d: p.d, seed: p.seed, old: +share(A, p).toFixed(2), now: +share(B, p).toFixed(2) })); return { looked: people.length, seen: seen.filter((p: any) => p.old > 0.15).length, missing: seen.filter((p: any) => p.old > 0.15 && p.now < 0.4 * p.old) };
        }, [b64('none'), b64(names[0]), b64(names[1]), info['new' + cm].people]); info['missing' + cm] = gone; const c0 = info[names[0] + cm].crowd, c1 = info['new' + cm].crowd;
        console.log(quality, 'camera', cm || 'a', `people within 45 m in view ${gone.looked}, visible with ${names[0]} bodies ${gone.seen}, missing with new ones ${gone.missing.length}`, JSON.stringify(gone.missing), `| drawn mid/far/near/culled/overflow ${[c0, c1].map((c: any) => [c.mid, c.far, c.near, c.culled, c.overflow].join('/')).join(' -> ')}`);
      }
    }
    await gpuReport();
    fs.writeFileSync(path.join(out, `${quality}_ab.json`), JSON.stringify({ url: q.toString(), info, logs: logs.slice(0, 60) })); console.log(logs.filter((l) => !/GL Driver|deprec|renamed|removed/.test(l)).slice(0, 10).join('\n')); await browser.close(); process.exit(0);
  }
  const shots = arg('shots', '0,20,60').split(',').map(Number), base = Date.now(), res: any[] = [];
  for (const s of shots) {
    await page.waitForTimeout(Math.max(0, base + s * 1000 - Date.now()));
    const st = await page.evaluate(() => {
      const c = (window as any).__crowd, T = (window as any).__T74, i = T.renderer.info, V = T.camera ?? null; void V;
      const cam = c.camera; const people: any[] = [];
      for (const [id, s] of c.agents) if (s.d <= 60) { const p = [s.lastX, s.lastZ]; c.sphere.center.set(p[0], c.cp.y - 0.7, p[1]); if (!c.frustum.intersectsSphere(c.sphere)) continue; const v = c.sphere.center.clone().project(cam); people.push({ id, d: +s.d.toFixed(1), x: +((v.x + 1) / 2).toFixed(3), y: +((1 - v.y) / 2).toFixed(3), near: !!s.near, lod: s.nearLod, pending: s.pending, tpl: s.tpl }); }
      people.sort((a, b) => a.d - b.d);
      const stuck = [...c.agents].filter(([, s]: any) => s.pending).map(([id, s]: any) => ({ id, headId: s.headId ?? null, headLoaded: !!s.head, seed: s.seed, lod: s.nearLod }));
      return { stuck, stats: { ...c.stats }, nearPending: c.pendingBuilds, planned: c.plan.length, cam: cam.position.toArray(), draws: i.render.drawCalls, tris: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, heapMB: Math.round((performance as any).memory?.usedJSHeapSize / 1048576), backend: T.backend, veil: !!document.querySelector('.t74-veil.on'), top: document.elementsFromPoint(800, 600).slice(0, 5).map((e) => `${e.tagName}.${e.className}|${getComputedStyle(e).backgroundColor}|${getComputedStyle(e).opacity}`), screen: T.screen, mode: T.mode, exposure: T.renderer.toneMappingExposure, people };
    });
    const f = path.join(out, `${quality}_${s}s.png`);
    if (wgpu) { const b = await page.evaluate(() => (window as any).__wgpu.readCanvas()); fs.writeFileSync(f, Buffer.from(b, 'base64')); } else await page.screenshot({ path: f });
    res.push({ s, ...st }); console.log(quality, `+${s}s`, el(), `templates ${st.stats.templatesReady}/${st.planned} near ${st.stats.near} pending ${st.nearPending} mid ${st.stats.mid} far ${st.stats.far} instDraws ${st.stats.instDraws} nearDraws ${st.stats.nearDraws} draws ${st.draws} veil ${st.veil} ${st.screen} ${st.mode}`); if (args.includes('--diag')) console.log(JSON.stringify(st.top), st.exposure, logs.slice(0, 12).join('\n'));
  }
  const rec = await page.evaluate(() => (window as any).__rec);
  const cpu = rec.cpu.sort((a: number, b: number) => a - b); rec.cpu = { median: cpu[cpu.length >> 1], p95: cpu[Math.floor(cpu.length * 0.95)], n: cpu.length };
  fs.writeFileSync(path.join(out, `${quality}.json`), JSON.stringify({ quality, url: q.toString(), shots: res, rec, wgpu: wgpu ? await page.evaluate(() => { const w = (window as any).__wgpu; return { errorCount: w.errorCount, errors: w.errors, failed: w.failed.map((f: any) => f.label + ' ' + f.message.slice(0, 200)), lost: w.lost }; }) : null, logs: logs.slice(0, 60) }, null, 1));
  console.log(quality, 'updates', rec.updates, JSON.stringify(rec.by), 'cpu', JSON.stringify(rec.cpu), 'errors', logs.length);
  await browser.close(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
