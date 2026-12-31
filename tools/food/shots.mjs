/** Pictures of food in a room of the game. node tools/food/shots.mjs --dist <built game> --cams f.json --out dir [--times 14:00] [--quality high] [--size 960x540] [--only a,b] [--qs ..] [--gpu 1 = WebGPU] */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { serve } from './serve.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(`--${k}`); return i >= 0 ? A[i + 1] : d; }, out = opt('out', 'shots/food'), [W, H] = opt('size', '960x540').split('x').map(Number), only = opt('only', '').split(',').filter(Boolean);
const cams = JSON.parse(fs.readFileSync(opt('cams', 'tools/food/cams.json'), 'utf8')).filter((c) => !only.length || only.includes(c.name)), units = [...new Set(cams.map((c) => c.unit))]; fs.mkdirSync(out, { recursive: true }); const own = opt('dist', '') ? await serve(opt('dist', '')) : null, URL0 = own?.url ?? opt('url', 'http://localhost:5173');
const gpu = opt('gpu', '0') === '1', b = await chromium.launch({ args: gpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  await Promise.all(units.flatMap((u) => opt('times', '14:00').split(',').map(async (t) => {
    const p = await b.newPage({ viewport: { width: W, height: H } }), mine = cams.filter((c) => c.unit === u); p.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' || /TSL|shader|food/i.test(m.text())) console.log('[page]', m.text().slice(0, 600)); });
    if (gpu) await p.addInitScript({ path: 'tools/integration/wgpuProbe.js' });   // a WebGPU frame is read from its stand-in canvas
    await p.goto(`${URL0}/?interiors=1&${gpu ? '' : 'webgl=1&'}quality=${opt('quality', 'high')}&t=${t}&gallery=hero&unit=${u}&view=cam&story=none&look=hdr&atlas=1&cam=4,1.6,4,0,0&${opt('qs', '')}`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__INT?.ready, null, { timeout: +opt('wait', '90000') }); await p.waitForTimeout(+opt('settle', '1500'));
    for (const c of mine) {
      const s = await p.evaluate(async ({ at, look, fov }) => { const T = window.__INT, r = T.renderer, C = T.camera; r.setAnimationLoop(null); C.near = 0.02; C.fov = fov; C.updateProjectionMatrix(); C.position.set(...at); C.up.set(0, 1, 0); C.lookAt(...look); C.updateMatrixWorld(); T.food?.update(1, C.position);
        let o; const f = T.food?.object; for (const on of [false, true]) { if (f) f.visible = on; for (let q = 0; q < 2; q++) { r.info.reset?.(); r.render(T.scene, C); const i = r.info.render; o = { ...o, [on ? 'with' : 'without']: [i.drawCalls, i.triangles] }; o.png = r.domElement.toDataURL('image/png').slice(22); await new Promise((g) => requestAnimationFrame(g)); } } return { ...o, food: T.food?.stats, backend: T.backend }; }, { fov: 40, ...c }); if (gpu) s.png = await p.evaluate(() => window.__wgpu.readCanvas());
      fs.writeFileSync(path.join(out, `${c.name}_${t.replace(':', '')}.png`), Buffer.from(s.png, 'base64')); console.log(c.name, t, s.backend, 'draws, tris without', s.without, 'with', s.with, JSON.stringify(s.food));
    }
  })));
} finally { await b.close(); own?.close(); }
