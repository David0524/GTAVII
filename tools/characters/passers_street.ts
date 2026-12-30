/**
 * Ordinary passers-by (seeds) and cast (char.id) standing in the real game street near the start: --ids 11,22,char.x, --time 12:00,
 * --views front,side,back,close, --right/--move metres from the start, --out prefix. One picture per person and view. WebGL2 unless --webgpu.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(arg('root', path.resolve(import.meta.dirname, '../..'))), out = arg('out', 'street'), port = 5600 + Math.floor(Math.random() * 300);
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
const ids = arg('ids', '1,2,3').split(','), views = arg('views', 'front,side,back').split(','), mv = +arg('move', '0'), rt = +arg('right', '0');
const at = await page.evaluate(async ([ids, mv, rt]) => {
  const T = (window as any).__T74; while (!T.chars) await new Promise((r) => setTimeout(r, 500)); const p = T.player.pos ?? T.player.position, h = (T.player.heading ?? 0) as number, f = T.chars, out: number[][] = []; T.player.teleport(p.x, p.y + 0.5, p.z); await new Promise((r) => setTimeout(r, 6000));
  const y = p.y, cx = p.x - Math.sin(h) * (2.5 + mv) + Math.cos(h) * rt, cz = p.z - Math.cos(h) * (2.5 + mv) - Math.sin(h) * rt, chars: any[] = [];
  for (let i = 0; i < ids.length; i++) {
    const d = (i - (ids.length - 1) / 2) * 1.6, c = await f.spawnAsync(T.scene, /^char/.test(ids[i]) ? { seed: 1, hero: ids[i] } : { seed: +ids[i] }); { const X = cx + Math.cos(h) * d, Z = cz - Math.sin(h) * d, g = T.surfaceAt?.(X, Z, y + 1); c.object.position.set(X, typeof g === 'number' ? g : g?.y ?? y, Z); } c.object.rotation.y = h; chars.push(c); out.push([c.object.position.x, c.object.position.y, c.object.position.z, h]);
  }
  (window as any).__passers = chars; let t = performance.now(); const tick = () => { const n = performance.now(), dt = Math.min(0.1, (n - t) / 1000); t = n; for (const c of chars) { c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: h, mode: 'walk' }); c.update(dt); } requestAnimationFrame(tick); }; tick(); return out;
}, [ids, mv, rt] as [string[], number, number]);
console.log(JSON.stringify(at)); await page.waitForTimeout(+arg('stand', '15000'));
const A: Record<string, [number, number, number]> = { front: [0, 2.9, 1.05], side: [90, 2.9, 1.05], back: [180, 2.9, 1.05], quarter: [35, 2.9, 1.05], close: [20, 1.15, 1.42] };
for (let i = 0; i < ids.length; i++) for (const v of views) {
  const [a, d, up] = A[v], [x, y, z, h] = at[i], k = h + (a * Math.PI) / 180; // (seen along the way it faces: the camera looks back at it)
  // the others stand aside for a side view
  await page.evaluate(([X, Y, Z, yaw, n]) => { (window as any).__passers.forEach((c: any, j: number) => { c.object.visible = j === n; }); (window as any).__T74.setCamera(X, Y, Z, yaw, 0); }, [x + Math.sin(k) * d, y + up, z + Math.cos(k) * d, (k * 180) / Math.PI, i]); await page.waitForTimeout(+arg('wait', '5000')); await shoot(`${out}_${ids[i]}_${v}.png`);
}
console.log('done'); await browser.close(); kill(); process.exit(0);
