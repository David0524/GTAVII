/**
 * Several camera views from one game page (vegetation stream): the page load is the slow part under SwiftShader.
 *   npx tsx tools/vegetation/closeup.ts <out> [--port 5179] [--q "quality=ultra&look=hdr&time=12:00"] [--w 1280 --h 720] "name|x,y,z,yaw,pitch[|HH:MM[|weather]]" ...
 * A view is shot once two samples 6 s apart look alike and are not blank (pipelines compile in the background).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const port = opt('port', '5179'), q = opt('q', 'quality=ultra&look=hdr&time=12:00&weather=clear'), W = +opt('w', '1280'), H = +opt('h', '720'), [out, ...views] = args;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&timescale=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&cam=${views[0].split('|')[1]}&${q}`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 });
await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
const diff = (a: string, c: string) => +execFileSync('python3', ['-I', '-c', 'import sys,numpy as np\nfrom PIL import Image\na,b=[np.asarray(Image.open(f).convert("L").resize((320,180))).astype(float) for f in sys.argv[1:]]\nprint(999 if b.mean()<4 or b.std()<4 else np.abs(a-b).mean())', a, c]).toString();
for (const v of views) {
  const [name, cam, time, weather] = v.split('|'), t0 = Date.now();
  await p.evaluate(`(() => { const T = window.__T74; T.freeze(true); ${time ? `T.worldClock.minutes = ${+time.split(':')[0] * 60 + +time.split(':')[1]};` : ''} ${weather ? `T.worldClock.weather = '${weather}';` : ''} T.setCamera(${cam}); })()`);
  await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(240_000)]);
  await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return !f || f.complete; })()`, null, { polling: 1000, timeout: 600_000 }).catch(() => undefined);
  // the baked light refills a slab a frame and the eye opens over ~3 s: far too few frames here, so a changed hour kept the old light. Finish both
  await p.evaluate('(() => { const g = window.__T74.gi; if (g) g.slices = 999; })()'); await p.waitForTimeout(3000);
  await p.waitForFunction('(() => { const g = window.__T74.gi; return !g || !g.stats || (g.stats.ready && !g.busy && !g.pending); })()', null, { polling: 500, timeout: 240_000 }).catch(() => console.log('baked light still busy'));
  await p.waitForTimeout(3000); await p.evaluate('(() => { const g = window.__T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()');
  const A = `${out}/${name}.png`, B = `${out}/.${name}_prev.png`; let d = 999;
  await p.screenshot({ path: B, timeout: 300_000 });
  for (let i = 0; i < 6 && d > 2.5; i++) { await p.waitForTimeout(6000); await p.screenshot({ path: A, timeout: 300_000 }); d = diff(B, A); fs.copyFileSync(A, B); }
  fs.rmSync(B, { force: true });
  const s = await p.evaluate(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); const i = window.__T74.renderer.info; return { draws: i.render.drawCalls, tris: i.render.triangles, veg: f?.stats, animals: (() => { const o = {}; window.__T74.scene.traverse((m) => { if (m.name?.startsWith('wildlife:') && m.geometry?.instanceCount) o[m.name.slice(9)] = m.geometry.instanceCount; }); return o; })() }; })()`);
  const eye = await p.evaluate('(() => { const g = window.__T74.gi; return g ? `eye ${(+g.ev).toFixed(2)} busy ${g.busy} exposure ${window.__T74.renderer.toneMappingExposure.toFixed(2)}` : "no bake"; })()');
  console.log(name, eye, `${((Date.now() - t0) / 1000).toFixed(0)}s settle ${d.toFixed(2)}`, JSON.stringify((s as { animals: unknown }).animals), JSON.stringify(s).slice(0, 420));
}
await b.close();
