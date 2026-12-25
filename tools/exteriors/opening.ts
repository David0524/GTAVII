/** The opening as a new player sees it: New Game, then a picture at each of the given seconds of the cutscene, with how many fronts are drawn whole.
 *    npx tsx tools/exteriors/opening.ts <dist> <out folder> [seconds, default 0.5,2,4,6,8,9.5,11,14,20,28] [high] */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const [dist, out, at = '0.5,2,4,6,8,9.5,11,14,20,28', tier = 'high'] = process.argv.slice(2), PORT = 8806; fs.mkdirSync(out, { recursive: true });
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock', '--outDir', dist], { stdio: 'ignore', detached: true }); for (let i = 0; i < 90; i++) { if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(3_000_000); await p.addInitScript('globalThis.__name = (f) => f; Element.prototype.requestPointerLock = () => Promise.resolve();'); p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 200)));
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&seed=1974&autoq=0&asynclink=0&look=hdr`); await p.waitForFunction('window.__T74'); await p.getByText(/^new game$/i).first().waitFor();
  await p.evaluate(`[...document.querySelectorAll('button')].find((b) => /^new game$/i.test(b.textContent.trim())).click()`); await p.waitForFunction('window.__T74.screen === "cutscene"', null, { polling: 500 });
  for (const s of at.split(',').map(Number)) {
    await p.waitForFunction(`(window.__T74.ui.cinema.t ?? -1) >= ${s} || window.__T74.screen !== "cutscene"`, null, { polling: 100 });
    const st = await p.evaluate(`(() => { const t = window.__T74, h = [...(t.world.heroes?.heroes?.values() ?? [])].filter((q) => q.group); return { t: t.ui.cinema.t, y: +t.camera.position.y.toFixed(1), fronts: h.length, whole: h.filter((q) => !q.farShown && !q.mileShown).length, airOn: !!t.world.heroes?.full, tris: t.renderer.info.render.triangles }; })()`);
    await p.screenshot({ path: `${out}/open_${String(s).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 }); console.log(s, JSON.stringify(st));
  }
} finally { await b.close(); if (srv.pid) process.kill(-srv.pid); }
