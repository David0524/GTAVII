/** What a room's food costs a frame: node tools/food/perf.mjs --dist <built game> --cams f.json --only a,b [--frames 40] [--rounds 2]
 *  Room without and with its food in turn, on the room page (WebGL2 in software: only the difference means anything, never the frame rate). Prints medians, ms:
 *  main = our own update and the renderer's call; frame = the same until the last pixel is there. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from './serve.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(`--${k}`); return i >= 0 ? A[i + 1] : d; }, only = opt('only', '').split(',').filter(Boolean), cams = JSON.parse(fs.readFileSync(opt('cams', 'tools/food/cams.json'), 'utf8')).filter((c) => !only.length || only.includes(c.name)), own = await serve(opt('dist', ''));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const c of cams) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(`${own.url}/?interiors=1&webgl=1&quality=${opt('quality', 'high')}&t=14:00&gallery=hero&unit=${c.unit}&view=cam&story=none&look=hdr&atlas=1&cam=4,1.6,4,0,0`, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__INT?.ready, null, { timeout: 600000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(async ([c, frames, rounds]) => {
      const T = window.__INT, r = T.renderer, C = T.camera, gl = r.getContext(), px = new Uint8Array(4), med = (a) => a.sort((x, y) => x - y)[a.length >> 1]; r.setAnimationLoop(null); C.near = 0.02; C.fov = c.fov; C.updateProjectionMatrix(); C.position.set(...c.at); C.lookAt(...c.look); C.updateMatrixWorld(); T.food.update(1, C.position); const out = [];
      const run = async (on, n) => { T.food.object.visible = on; const m = [], f = []; for (let i = 0; i < n; i++) { const t = performance.now(); if (on) T.food.update(1 / 60, C.position); r.render(T.scene, C); const u = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); m.push(u - t); f.push(performance.now() - t); await new Promise((q) => setTimeout(q, 0)); } return [med(m), med(f)]; };
      await run(true, 6); await run(false, 6); for (let k = 0; k < rounds; k++) out.push({ without: await run(false, frames), with: await run(true, frames) }); return { out, stats: T.food.stats.tris };
    }, [c, +opt('frames', '40'), +opt('rounds', '2')]);
    r.out.forEach((o, k) => console.log(c.unit, c.name, `round ${k + 1}: main ${o.without[0].toFixed(2)} -> ${o.with[0].toFixed(2)}, frame ${o.without[1].toFixed(1)} -> ${o.with[1].toFixed(1)} ms, food ${r.stats} triangles`)); await p.close();
  }
} finally { await b.close(); own.close(); }
