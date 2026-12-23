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
  const q = new URLSearchParams({ quality, fresh: '1', title: '0', hud: '0', minimap: '0', autoq: '0', time: arg('time', '17:30'), ...(wgpu ? {} : { webgl: '1' }),
    ...(args.includes('--at') ? { at: arg('at', '') } : {}), ...(args.includes('--cam') ? { cam: arg('cam', ''), camrel: '1' } : {}), ...((args.includes('--ab') && !args.includes('--newonly')) || args.includes('--cpu') ? { crowdkeep: '1' } : {}), ...Object.fromEntries(new URLSearchParams(arg('extra', ''))) });
  if (args.includes('--log')) page.on('console', (m) => console.log(m.type(), m.text().slice(0, 220))), page.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 300)));
  const t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
  await page.goto(`http://localhost:${port}/?${q}`);
  const watch = args.includes('--log') ? setInterval(() => { void page.evaluate(() => { let c: any = null; (window as any).__T74?.scene.traverse((o: any) => { if (o.userData?.crowd) c = o.userData.crowd; }); return c && { ready: c.stats.templatesReady, toBuild: c.toBuild.length, flight: c.tplInFlight, pool: c.pool?.people.length ?? null, poolWait: c.poolWait, worker: c.workerReady, anims: c.animsReady, failed: c.workerFailed, agents: c.agents.size, frame: c.frameNo, baked: c.stats.bakedReady, drawn: (window as any).__T74.drawnFrames, veil: !!document.querySelector('.t74-veil.on'), pend: (window as any).__wgpu?.async.filter((q: any) => q[2] === -1).length, pipes: (window as any).__wgpu?.async.length, errs: (window as any).__wgpu?.errorCount, batch: c.batch?.drawn.people }; }).then((r) => console.log('crowd', JSON.stringify(r))).catch(() => undefined); }, 8000) : null; void watch;
  await page.waitForFunction(() => { let c: any = null; (window as any).__T74?.scene.traverse((o: any) => { if (o.userData?.crowd) c = o.userData.crowd; }); if (!c) return false; (window as any).__crowd = c; return c.stats.templatesReady > 0; }, null, { polling: 500 });
  console.log(quality, 'first template', el());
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
    await page.waitForFunction(() => { const w = window as any, c = w.__crowd; if (!w.__list) { if (!w.__hook) { w.__hook = 1; const k = c.setAgents; c.setAgents = (l: any[]) => { if (l.length > 50) { w.__list = l.map((a) => ({ ...a })); window.requestAnimationFrame = () => 0; } return k(l); }; } return false; } if (c.toBuild.length) c.buildTemplates(6); c.joinPool(); return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 20, timeout: 400000 });
    console.log(quality, 'everyone in', el());
    const r = await page.evaluate(async () => {
      const c = (window as any).__crowd, sa = Object.getPrototypeOf(c).setAgents, list: any[] = (window as any).__list; c.q = { ...c.q, near: 0 };
      const out: any = { people: list.length }, run = (n: number, into?: any) => { for (let f = 0; f < n; f++) { for (const a of list) if (a.speed > 0) { a.x += Math.sin(a.yaw + c.yawOff) * a.speed / 60; a.z += Math.cos(a.yaw + c.yawOff) * a.speed / 60; } const t = performance.now(); sa.call(c, list); const ms = performance.now() - t; if (into) { into.ms.push(ms); for (const k of ['p1Ms', 'p2Ms', 'p3Ms']) into[k].push(c.stats[k]); into.mid = c.stats.mid; into.far = c.stats.far; } } };
      const R: any = {}; for (const m of ['old', 'new']) R[m] = { ms: [], p1Ms: [], p2Ms: [], p3Ms: [] };
      for (let k = 0; k < 6; k++) for (const m of k % 2 ? ['new', 'old'] : ['old', 'new']) { c.bakedOn = m === 'new'; run(20); run(100, R[m]); await new Promise((q) => setTimeout(q, 50)); }
      for (const m of ['old', 'new']) { out[m] = { mid: R[m].mid, far: R[m].far }; for (const k of ['ms', 'p1Ms', 'p2Ms', 'p3Ms']) { const v = R[m][k].sort((a: number, b: number) => a - b); out[m][k] = { median: +v[v.length >> 1].toFixed(3), mean: +(v.reduce((a: number, b: number) => a + b, 0) / v.length).toFixed(3), p95: +v[Math.floor(v.length * 0.95)].toFixed(3), n: v.length }; } }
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
  if (args.includes('--ab')) {
    // (WebGPU here draws a frame every 10 s or so: the bodies are asked for between frames, not only once a frame)
    if (wgpu) await page.evaluate(() => { const c = (window as any).__crowd, t = setInterval(() => { if (c.toBuild.length) c.buildTemplates(6); else clearInterval(t); }, 100); });
    // (people of the pool join one a frame, and a frame here takes seconds)
    await page.evaluate(() => { const c = (window as any).__crowd, t = setInterval(() => { if (c.poolIdx.size && c.stats.bakedReady >= c.poolIdx.size) clearInterval(t); // (joinPool frees the old bodies after this)
      else c.joinPool?.(); }, 100); });
    // (the template bodies the pool replaces go one a frame too)
    if (args.includes('--newonly')) await page.waitForFunction(() => { const c = (window as any).__crowd; if (c.oldFreed >= c.poolIdx.size) return true; c.joinPool(); return false; }, null, { polling: 100, timeout: 120000 });
    // the same frozen street twice: old mid bodies, baked ones (needs ?crowdbake=1). The near limit is 0, so everyone is a mid body
    await page.waitForFunction(() => { const c = (window as any).__crowd; return c.stats.templatesReady >= c.plan.length && c.stats.bakedReady >= c.poolIdx.size && c.poolIdx.size > 0; }, null, { polling: 1000, timeout: 400000 });
    // WebGPU: every pipeline asked for has been built (an object whose pipeline is pending draws nothing)
    if (wgpu) await page.waitForFunction(() => { const w = (window as any).__wgpu; return performance.now() > 60000 && w.async.every((a: any) => a[2] !== -1); }, null, { polling: 1000, timeout: 240000 }).catch(() => console.log('pipelines still pending'));
    await page.evaluate(() => { const T = (window as any).__T74, c = (window as any).__crowd; T.freeze(true); c.frozen = true; c.q = { ...c.q, near: +(new URLSearchParams(location.search).get('abnear') ?? 0) }; for (const e of document.body.querySelectorAll('*')) if (!e.querySelector('canvas') && e.tagName !== 'CANVAS' && e.tagName !== 'SCRIPT') (e as HTMLElement).style.visibility = 'hidden'; });
    const frames = async (n: number) => { const f0 = await page.evaluate(() => (window as any).__T74.drawnFrames); await page.waitForFunction((k) => (window as any).__T74.drawnFrames >= k, f0 + n, { polling: 200, timeout: 600000 }); };
    const info: any = {};
    // --ab3: also the baked bodies as one instanced draw each (?crowdbatch=both), to compare with the batch
    // --cam2 x,z,yaw: the same moment from a second place
    const cams = ['', ...(args.includes('--cam2') ? ['b'] : [])];
    for (const cm of cams) { if (cm) { await page.evaluate((v) => { const c = (window as any).__crowd, [x, z, yaw] = v.split(',').map(Number); (window as any).__T74.setCamera(x, c.cp.y, z, yaw, -3); }, arg('cam2', '')); await frames(wgpu ? 3 : 6); }
    for (const which of args.includes('--newonly') ? ['new'] : args.includes('--ab3') ? ['old', 'each', 'new'] : ['old', 'new']) {
      await page.evaluate((w) => { const c = (window as any).__crowd; c.bakedOn = w !== 'old'; c.batchOn = w === 'new'; }, which); await frames(wgpu ? 3 : 8);
      // a black read-back is a frame that has not been drawn yet (WebGPU), not a result
      const shot = path.join(out, `${quality}_${which}${cm}.png`); let dark = 0; for (; dark < 15; dark++) { await snap(shot); const lit = await page.evaluate(async (b) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(40, 20), x = c.getContext('2d')!; x.drawImage(im, 0, 0, 40, 20); const d = x.getImageData(0, 0, 40, 20).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n / 800; }, fs.readFileSync(shot).toString('base64')); if (lit > 0.5) break; await frames(1); }
      if (dark) console.log(quality, which + cm, dark < 15 ? `picture after ${dark} dark read-backs` : 'STILL DARK: no picture');
      // (one frame can hold a probe or a shadow map that is only redrawn now and then: the scene's draws are taken over several)
      const D: number[] = []; for (let k = 0; k < (wgpu ? 2 : 7); k++) { await frames(1); D.push(await page.evaluate(() => (window as any).__T74.renderer.info.render.drawCalls)); }
      info[which + cm] = await page.evaluate(() => { const c = (window as any).__crowd, i = (window as any).__T74.renderer.info.render, P: any[] = []; for (const [id, s] of c.agents) { if (!(s.d <= 45)) continue; const T = c.templates[s.tpl], a = c.lastPos.get(id); c.sphere.center.set(a[0], (s.y ?? 0) + 0.9, a[1]); if (!c.frustum.intersectsSphere(c.sphere)) continue; const top = c.sphere.center.clone().setY((s.y ?? 0) + 1.85).project(c.camera), bot = c.sphere.center.clone().setY(s.y ?? 0).project(c.camera); P.push({ id, wx: +a[0].toFixed(2), wz: +a[1].toFixed(2), d: +s.d.toFixed(1), x: (top.x + 1) / 2, y0: (1 - top.y) / 2, y1: (1 - bot.y) / 2, baked: !!T?.baked, seed: c.personOf(s.tpl)?.seed ?? null, state: s.kState, speed: s.kBand, arch: (window as any).__rec.arch?.get(id) ?? '', kind: T?.kind }); } return { people: P.sort((a, b) => a.d - b.d), draws: i.drawCalls, tris: i.triangles, crowd: { ...c.stats }, pool: c.poolIdx.size }; });
      info[which + cm].drawsSeen = D; D.sort((a, b) => a - b); info[which + cm].drawsMedian = D[D.length >> 1];
      console.log(quality, which + cm, 'draws (median)', D[D.length >> 1], JSON.stringify(D), 'tris', info[which + cm].tris, 'crowd mid', info[which + cm].crowd.mid, 'instDraws', info[which + cm].crowd.instDraws, 'midTris', info[which + cm].crowd.midTris, 'shadowDraws', info[which + cm].crowd.shadowDraws, 'shapes', info[which + cm].crowd.batchShapes, 'cpu', info[which + cm].crowd.cpuMs.toFixed(2));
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
      for (const [id, s] of c.agents) if (s.d <= 60) { const p = c.lastPos.get(id); c.sphere.center.set(p[0], c.cp.y - 0.7, p[1]); if (!c.frustum.intersectsSphere(c.sphere)) continue; const v = c.sphere.center.clone().project(cam); people.push({ id, d: +s.d.toFixed(1), x: +((v.x + 1) / 2).toFixed(3), y: +((1 - v.y) / 2).toFixed(3), near: !!s.near, lod: s.nearLod, pending: s.pending, tpl: s.tpl }); }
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
