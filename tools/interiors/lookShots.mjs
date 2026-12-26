/**
 * Before / after pictures of story rooms in the real game (High by default), from fixed cameras, day and night, on either graphics system.
 *   node tools/interiors/lookShots.mjs --dist <built game> --out <dir> [--gpu webgl|webgpu] [--times 14:00,22:50] [--cams lobby_in,hall] [--qs a=b] [--probe tools/perf/wgpuProbe.js] [--size 1280x720]
 * Cameras are in the building's own frame (metres: x along the front, y up from its floor, z inward), so a moved lot moves them too.
 * --list names what the rooms draw. One page per time of day. A WebGPU frame waits for the GPU's earlier work (wgpuProbe.js) and is read from its stand-in canvas.
 */
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(`--${k}`); return i >= 0 ? A[i + 1] : d; };
const dist = path.resolve(opt('dist', 'dist')), out = path.resolve(opt('out', 'shots/look')), gpu = opt('gpu', 'webgl'), times = opt('times', '14:00,22:50').split(','), only = opt('cams', '').split(',').filter(Boolean), [W, H] = opt('size', '1280x720').split('x').map(Number);
const FRAMES = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'lookFrames.json'), 'utf8'));   // each interior's own frame in the world: x along u, z along n; a camera's yaw 0 looks inward (local +z)
const CAMS = JSON.parse(fs.readFileSync(opt('camfile', path.join(import.meta.dirname, 'lookCams.json')), 'utf8')).filter((c) => !only.length || only.includes(c.name));
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)), g = f.endsWith('/') ? f + 'index.html' : f; if (!g.startsWith(dist) || !fs.existsSync(g) || fs.statSync(g).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(g)] ?? 'application/octet-stream' }); fs.createReadStream(g).pipe(r); });
await new Promise((r) => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`;
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], wg = ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'];
const browser = await chromium.launch({ args: gpu === 'webgpu' ? [...wg, ...gl] : gl }), t0 = Date.now(), say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, gpu, ...a);
try {
  for (const time of times) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); page.setDefaultTimeout(600_000);
    page.on('pageerror', (e) => say('[pageerror]', e.message.slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') say('[error]', m.text().slice(0, 300)); });
    if (gpu === 'webgpu') await page.addInitScript({ path: opt('probe', 'tools/perf/wgpuProbe.js') });
    const world = (c) => { const F = FRAMES[c.unit ?? 'interior.corwin_lobby'], [x, y, z] = c.at, a = (c.yaw * Math.PI) / 180, dx = Math.sin(a), dz = Math.cos(a); return [F.ox + F.ux * x + F.nx * z, F.oy + y, F.oz + F.uz * x + F.nz * z, (Math.atan2(-(F.ux * dx + F.nx * dz), -(F.uz * dx + F.nz * dz)) * 180) / Math.PI, c.pitch ?? 0]; }, c0 = world(CAMS[0]);
    await page.goto(`${base}?${gpu === 'webgl' ? 'webgl=1&' : ''}quality=${opt('quality', 'high')}&cam=${c0.join(',')}&at=${c0[0] + 3},${c0[2] + 2},0&time=${time}&timescale=0&title=0&hud=0&adaptive=0&autoq=0&${opt('qs', '')}`);
    await page.waitForFunction(() => window.__T74, null); say(time, 'game up');
    await page.evaluate(() => window.__T74.whenIdle()); say(time, 'idle');
    for (const c of CAMS) {
      // the player stands on the same floor, behind the camera and a step aside: people take their places only around the player
      // "who": [x, z, yaw] in the room's frame stands the player there instead (face close-ups)
      if (c.who) { const [x, , z, yaw] = world({ ...c, at: [c.who[0], c.at[1], c.who[1]], yaw: c.who[2] }), y = world(c)[1]; await page.evaluate(([X, Y, Z, h]) => window.__T74.teleport?.(X, Y, Z, h), [x, y - 1.6, z, yaw]); }
      else { const [x, y, z, yaw] = world(c), a = (yaw * Math.PI) / 180, bx = Math.sin(a) * 0.7 + Math.cos(a) * 0.5, bz = Math.cos(a) * 0.7 - Math.sin(a) * 0.5; await page.evaluate(([X, Y, Z, h]) => window.__T74.teleport?.(X, Y, Z, h), [x + bx, y - 1.6, z + bz, yaw]); }
      const st = await page.evaluate(async ([p, wait, wantList]) => {
        const t = window.__T74; t.setCamera(...p);
        const until = performance.now() + wait; let n = 0; while (performance.now() < until || n < 12) { await new Promise((q) => requestAnimationFrame(q)); n++; }
        // the rooms' own share of the frame: everything under the interiors' groups (bodies, street and shadows are not in it)
        let room = 0, roomTris = 0; const undo = [], by = {}; t.scene.traverse((m) => { if (!m.isMesh) return; let g = m; while (g && !/^interior/.test(g.name)) g = g.parent; if (!g) return; const f = m.onAfterRender; undo.push([m, f]);
          m.onAfterRender = function (...a) { room++; const w = `${g.name}/${m.name || m.parent.name || m.material.type}`; by[w] = (by[w] ?? 0) + 1; const e = m.geometry, n = Math.min(e.drawRange.count, e.index?.count ?? e.attributes.position.count); roomTris += n / 3; return f?.apply(this, a); }; });
        await new Promise((q) => requestAnimationFrame(q)); await new Promise((q) => requestAnimationFrame(q)); room = roomTris = 0; for (const q in by) delete by[q]; await new Promise((q) => requestAnimationFrame(q)); const r = [room, Math.round(roomTris)]; for (const [m, f] of undo) m.onAfterRender = f;
        const i = t.renderer.info.render; return { frames: n, roomDraws: r[0], roomTris: r[1], ...(wantList ? { by } : {}), draws: i.drawCalls, tris: i.triangles, backend: t.backend, ...(window.__roomPeople ? { people: window.__roomPeople } : {}) };
      }, [world(c), +opt('settle', '4000'), A.includes('--list')]);
      if (A.includes('--noguests')) await page.evaluate(async () => { window.__T74.scene.traverse((o) => { if (o.isSkinnedMesh || /^(crowd|people|cast|peds)/i.test(o.name)) { o.visible = false; Object.defineProperty(o, 'visible', { get: () => false, set() {} }); } }); for (let q = 0; q < 3; q++) await new Promise((r) => requestAnimationFrame(r)); });   // the room without anybody in it
      const f = path.join(out, `${c.name}_${time.replace(':', '')}_${gpu}.png`);
      if (gpu === 'webgpu') fs.writeFileSync(f, Buffer.from(await page.evaluate(() => window.__wgpu.readCanvas()), 'base64')); else await page.screenshot({ path: f });
      say(time, c.name, JSON.stringify(st));
    }
    await page.close();
  }
} finally { await browser.close(); srv.close(); }
