/**
 * Quick pictures of one story room in the interiors test page (same room material as the game, no city): for work in progress. Proof pictures: lookShots.mjs.
 *   node tools/interiors/roomShots.mjs --dist <built game> --out <dir> [--unit interior.corwin_lobby] [--times 14:00,22:50] [--cams a,b] [--quality high] [--size 960x540] [--qs ..]
 */
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(`--${k}`); return i >= 0 ? A[i + 1] : d; };
const dist = path.resolve(opt('dist', 'dist')), out = path.resolve(opt('out', 'shots/look')), unit = opt('unit', 'interior.corwin_lobby'), only = opt('cams', '').split(',').filter(Boolean), [W, H] = opt('size', '960x540').split('x').map(Number);
const cams = JSON.parse(fs.readFileSync(opt('camfile', path.join(import.meta.dirname, 'lookCams.json')), 'utf8')).filter((c) => (opt("kind") || (c.unit ?? "interior.corwin_lobby") === unit) && (!only.length || only.includes(c.name)));
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)), g = f.endsWith('/') ? f + 'index.html' : f; if (!g.startsWith(dist) || !fs.existsSync(g) || fs.statSync(g).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(g)] ?? 'application/octet-stream' }); fs.createReadStream(g).pipe(r); });
await new Promise((r) => srv.listen(0, r)); const t0 = Date.now(), say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a);
const gpu = opt('gpu', '') === 'webgpu';   // --gpu webgpu --probe wgpuProbe.js
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(gpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : [])] });
try {
  // one page per time of day; the page's own loop is stopped and each camera is drawn by hand (software graphics fall behind a running loop)
  await Promise.all(opt('times', '14:00').split(',').map(async (time) => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), c0 = cams[0]; page.on('pageerror', (e) => say('[pageerror]', e.message.slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' || /failed|stale/.test(m.text())) say('[page]', m.text().slice(0, 300)); });
    if (gpu) await page.addInitScript({ path: opt('probe', 'tools/perf/wgpuProbe.js') });
    await page.goto(`http://localhost:${srv.address().port}/?interiors=1&${gpu ? '' : 'webgl=1&'}quality=${opt('quality', 'high')}&t=${time}&gallery=${opt("kind", "hero")}&unit=${unit}&view=cam&story=none&look=hdr&atlas=1&fov=65&cam=${[...c0.at, c0.yaw + 180, 0].join(',')}&${opt('qs', '')}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__INT?.ready, null, { timeout: 120_000 });
    await page.waitForFunction(() => window.__INT.renderer.info.render.drawCalls > 5, null, { timeout: 60_000, polling: 200 }); await page.waitForTimeout(+opt('settle', '1500'));
    for (const c of cams) {
      const st = await page.evaluate(async ([at, yaw, pitch, fov]) => { const t = window.__INT, r = t.renderer, k = Math.PI / 180; r.setAnimationLoop(null); t.camera.rotation.order = 'YXZ'; t.camera.fov = fov; t.camera.updateProjectionMatrix(); t.camera.position.set(...at); t.camera.rotation.set(pitch * k, yaw * k, 0); t.camera.updateMatrixWorld();
        let o; for (let q = 0; q < 3; q++) { r.info.reset?.(); r.render(t.scene, t.camera); const i = r.info.render; o = { draws: i.drawCalls, tris: i.triangles }; o.png = window.__wgpu ? await window.__wgpu.readCanvas() : r.domElement.toDataURL('image/png').slice(22); await new Promise((f) => requestAnimationFrame(f)); } return o; }, [c.at, c.yaw + 180, c.pitch ?? 0, c.fov ?? 65]);
      fs.writeFileSync(path.join(out, `${c.name}_${time.replace(':', '')}.png`), Buffer.from(st.png, 'base64')); say(time, c.name, st.draws, 'draws', st.tris, 'tris');
    }
  }));
} finally { await browser.close(); srv.close(); }
