/**
 * Teddy and Nick in the real game street, from in front, the side, behind and walking: --root a checkout, --time 13:00,
 * --quality high|medium, --lead teddy|nick, --q extra (e.g. "oldfit&oldarms"), --out prefix. WebGL2 unless --webgpu (then: no picture in this container).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(arg('root', path.resolve(import.meta.dirname, '../..'))), out = arg('out', 'leads'), port = 5600 + Math.floor(Math.random() * 300);
const server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
const kill = () => { try { process.kill(-server.pid!, 'SIGKILL'); } catch { /* gone */ } }; process.on('exit', kill);
await new Promise<void>((res, rej) => { const t = setTimeout(() => rej(new Error('vite did not start')), 60000); server.stdout!.on('data', (d) => { if (/Local:|ready in/i.test(String(d))) { clearTimeout(t); res(); } }); });
// --webgpu <tools/perf/wgpuProbe.js of claude/perf-74>: the game on WebGPU (SwiftShader); its canvas is a texture here, read back for the pictures
const args_ = (k: string) => process.argv.includes(`--${k}`), GPU = arg('webgpu', '');
const browser = await chromium.launch({ args: GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +arg('w', '1000'), height: +arg('h', '1000') }, deviceScaleFactor: 1 }); page.setDefaultTimeout(900000); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.addInitScript('globalThis.__name = (f) => f'); // (tsx names functions through it)
if (GPU) { await page.addInitScript({ path: GPU }); page.on('console', (m) => { if (/\[wgpu\]|error/i.test(m.text())) console.log('  ', m.text().slice(0, 300)); }); }
await page.goto(`http://localhost:${port}/?quality=${arg('quality', 'high')}&fresh=1&title=0&hud=0&minimap=0&autoq=0&sim=0${GPU ? '' : '&webgl=1'}&look=hdr&seed=1974&time=${arg('time', '13:00')}&${arg('q', '')}`);
await page.waitForFunction(() => (window as any).__T74, null, { timeout: 600000 }); await page.evaluate(() => (window as any).__T74.whenIdle()); await page.waitForTimeout(+arg('settle', '30000'));
/** the page's picture; on WebGPU the stand-in canvas texture, read back and written as a PNG by the page */
const shoot = async (path: string) => {
  if (!GPU) { await page.screenshot({ path, timeout: 300000 }); return; }
  const url = await page.evaluate(async () => {
    const W = (window as any).__wgpu, t = W.canvasTex, d = W.dev, w = t.width, h = t.height, row = Math.ceil((w * 4) / 256) * 256, b = d.createBuffer({ size: row * h, usage: 9 }), e = d.createCommandEncoder();
    e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [w, h]); d.queue.submit([e.finish()]); await b.mapAsync(1); const s = new Uint8Array(b.getMappedRange()), im = new ImageData(w, h), bgra = /^bgra/.test(t.format);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * row + x * 4, o = (y * w + x) * 4; im.data[o] = s[i + (bgra ? 2 : 0)]; im.data[o + 1] = s[i + 1]; im.data[o + 2] = s[i + (bgra ? 0 : 2)]; im.data[o + 3] = 255; }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.putImageData(im, 0, 0); return c.toDataURL('image/png');
  }); fs.writeFileSync(path, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
};
const r = await page.evaluate(async () => {
  const T = (window as any).__T74, p = T.player.pos ?? T.player.position; const f = T.characters ?? T.factory;
  return { keys: Object.keys(T).join(' '), pos: [p.x, p.y, p.z], factory: !!f?.spawn, heading: T.player.heading ?? T.player.yaw };
}); console.log(JSON.stringify(r));
const spots: [string, number, number, number][] = [['front', 0, 3.1, 0], ['side', 90, 3.1, 0], ['back', 180, 3.1, 0], ['close', 180, 1.6, 0]];
// --move <m>: that far ahead of the spawn, out of the buildings' shade
const mv = +arg('move', '0'), hd0 = (r.heading ?? 0) as number, D = +arg('dist', '3.1'); let [x, y, z] = r.pos as number[]; const rt = +arg('right', '0'); x += -Math.sin(hd0) * mv + Math.cos(hd0) * rt; z += -Math.cos(hd0) * mv - Math.sin(hd0) * rt; for (const s of spots) if (s[2] > 2) s[2] = D;
// each lead stands on the ground with the clock running, then walks (its own keys); the picture is taken from a free camera
const lead = arg('lead', 'teddy');
if (lead !== 'teddy') { console.log(JSON.stringify(await page.evaluate((id) => (window as any).__T74.host.act({ kind: 'switchLead', lead: id }), arg('leadId', 'char.nick_varelas')))); await page.waitForTimeout(+arg('swap', '20000')); }
// (at the spawn he can stand 15 cm inside the pavement until something moves him: set him down on it)
await page.evaluate(([X, Y, Z]) => { const T = (window as any).__T74; T.player.teleport(X, Y + 0.5, Z); }, [x, y, z]); await page.waitForTimeout(12000);
// --walk: walking on his own keys under the game's own camera (a free camera stops the player): away from it, toward it, across it
if (args_('walk')) {
  for (const [name, key] of [['walk_away', 'KeyW'], ['walk_front', 'KeyS'], ['walk_side', 'KeyD']] as const) {
    const at = () => page.evaluate(() => { const q = (window as any).__T74.player.pos; return [q.x, q.y, q.z]; }), p0 = await at(); await page.keyboard.down(key); await page.waitForTimeout(+arg('hold', '6000'));
    for (const k of [0, 1]) { await shoot(`${out}_${lead}_${name}${k}.png`); await page.waitForTimeout(350); }
    const p1 = await at(); await page.keyboard.up(key); console.log(name, 'went', Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(2), 'm'); await page.waitForTimeout(2500);
  }
  if (GPU) console.log('wgpu', JSON.stringify(await page.evaluate(() => { const W = (window as any).__wgpu; return { adapter: W.adapter, lost: W.lost, errorCount: W.errorCount, errors: W.errors.slice(0, 5), failed: W.failed.map((f: any) => [f.label, f.message]), pipelines: W.async.length + W.sync.length, interStage: W.interStage }; })));
await browser.close(); kill(); process.exit(0);
}
for (const [name, a, d] of spots) {
  const h = ((r.heading ?? 0) as number) + (a * Math.PI) / 180, cx = x + Math.sin(h) * d + Math.cos((r.heading ?? 0) as number) * 0.47, cz = z + Math.cos(h) * d - Math.sin((r.heading ?? 0) as number) * 0.47;
  await page.evaluate(([X, Y, Z, yaw]) => (window as any).__T74.setCamera(X, Y, Z, yaw, -3), [cx, y + 1.15, cz, (h * 180) / Math.PI]); await page.waitForTimeout(6000);
  await shoot(`${out}_${lead}_${name}.png`); console.log(name);
}
if (GPU) console.log('wgpu', JSON.stringify(await page.evaluate(() => { const W = (window as any).__wgpu; return { adapter: W.adapter, lost: W.lost, errorCount: W.errorCount, errors: W.errors.slice(0, 5), failed: W.failed.map((f: any) => [f.label, f.message]), pipelines: W.async.length + W.sync.length, interStage: W.interStage }; })));
await browser.close(); kill(); process.exit(0);
