/**
 * What does walking up to a room and through its door cost in one frame? Wraps WebGL2's upload calls and the frame loop in the
 * street test scene, streams a unit in, then walks from 12 m outside to 3 m inside, and prints the worst frames: main-thread
 * ms (JavaScript only: the software GL here says nothing about a real GPU) and bytes handed to the GPU, by kind.
 *   npm run build && npx tsx tools/interiors/entrySpike.ts <unit id>[,id] [--quality high] [--webgpu wgpuProbe.js [--shot out.png]]
 * --webgpu: the same walk on WebGPU, with PERF's probe (tools/perf/wgpuProbe.js on their branch) holding each frame until the
 * software GPU has caught up; without it the full scene hangs here. --shot saves what the last frame drew.
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { decodeIndex } from '../../src/interiors/indexFormat';
const ROOT = path.resolve(import.meta.dirname, '../..'), ids = process.argv[2].split(','), q = process.argv.includes('--quality') ? process.argv[process.argv.indexOf('--quality') + 1] : 'high', extra = process.argv.includes('--q') ? '&' + process.argv[process.argv.indexOf('--q') + 1] : '';
const arg = (k: string) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : ''), probe = arg('--webgpu'), shot = arg('--shot');
const idx = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/data/interiors/index.json'), 'utf8')), () => undefined);
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', '4176', '--strictPort'], { cwd: ROOT, stdio: 'pipe', detached: true }); await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(probe ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] : [])] });
try {
  for (const id of ids) {
    const e = idx.buildings.flatMap((b) => b.units.filter((u) => u.id === id).map((u) => ({ b, u })))[0], u = e.u, dx = u.ox + u.ux * u.door.t, dz = u.oz + u.uz * u.door.t;
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } }); page.on('pageerror', (x) => console.log('pageerror', x.message));
    await page.addInitScript('window.__name = (f) => f');   // tsx's helper for named functions, absent in the page
    if (probe) await page.addInitScript(fs.readFileSync(probe, 'utf8'));
    page.on('console', (m) => { if (m.text().includes('[wgpu]')) console.log(m.text().slice(0, 300)); });
    await page.addInitScript(() => {
      const W = window as any, F = (W.__F = { buf: 0, tex: 0, pages: 0, upMs: 0, log: [] as any[], on: false, js: 0 }), P = WebGL2RenderingContext.prototype as any, bytes = (a: any[]) => { for (const x of a) { if (x && x.byteLength !== undefined) return x.byteLength; if (x && x.width && x.height) return x.width * x.height * 4; } return 0; };
      for (const n of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexSubImage3D', 'compressedTexImage2D']) { const o = P[n]; P[n] = function (...a: any[]) { const t = performance.now(), r = o.apply(this, a); F.upMs += performance.now() - t; const b = bytes(a); if (n.startsWith('buffer')) F.buf += b; else { F.tex += b; if (b >= 512 * 512 * 4) F.pages++; } return r; }; }
      if ((globalThis as any).GPUQueue) { const Q = (globalThis as any).GPUQueue.prototype, wrap = (n: string, size: (a: any[]) => number, buf: boolean) => { const o = Q[n]; Q[n] = function (...a: any[]) { const t = performance.now(), v = o.apply(this, a); F.upMs += performance.now() - t; const b = size(a); if (buf) F.buf += b; else { F.tex += b; if (b >= 512 * 512 * 4) F.pages++; } return v; }; }, px = (z: any) => (z.width ?? z[0]) * (z.height ?? z[1] ?? 1) * (z.depthOrArrayLayers ?? z[2] ?? 1);
        wrap('writeBuffer', (a) => (a[4] !== undefined ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : a[2].byteLength), true); wrap('writeTexture', (a) => a[1].byteLength, false); wrap('copyExternalImageToTexture', (a) => px(a[2]) * 4, false); }
      const raf = W.requestAnimationFrame.bind(W); W.requestAnimationFrame = (cb: any) => raf((t: number) => { const s = performance.now(); F.buf = F.tex = F.pages = F.upMs = 0; cb(t); if (F.on) F.log.push({ js: performance.now() - s - 0, up: F.upMs, buf: F.buf, tex: F.tex, pages: F.pages }); });
    });
    await page.goto(`http://localhost:4176/?interiors=1${probe ? '' : '&webgl=1'}&quality=${q}&t=11:00&at=${(dx - u.nx * 60).toFixed(1)},${(dz - u.nz * 60).toFixed(1)},0${extra}`);
    await page.waitForFunction(() => (window as any).__INT?.ready, null, { timeout: 180_000 }); await page.evaluate(() => (window as any).__INT.whenIdle());
    const res = await page.evaluate(async (uid) => { const D = (window as any).__INT, F = (window as any).__F, fr = (n: number) => new Promise<void>((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), out: any = {};
      const phase = async (name: string, fn: () => Promise<void>) => { F.log = []; F.on = true; await fn(); F.on = false; const L = F.log, m = (k: string) => Math.max(0, ...L.map((x: any) => x[k])), s = (k: string) => L.reduce((a: number, x: any) => a + x[k], 0); out[name] = { frames: L.length, uploadMsMax: +m('up').toFixed(1), bufMaxMB: +(m('buf') / 1e6).toFixed(2), texMaxMB: +(m('tex') / 1e6).toFixed(2), texTotalMB: +(s('tex') / 1e6).toFixed(1), bigPages: s('pages'), installMsMax: +D.interiors.stats.installMsMax.toFixed(1), cardMsMax: +D.interiors.stats.cardMsMax.toFixed(1) }; };
      D.interiors.stats.installMsMax = D.interiors.stats.cardMsMax = 0;
      await phase('stream in, 30 m off', async () => { D.walkTo(uid, 26); await fr(4); await D.whenIdle(); await fr(12); });
      await phase('walk to the door', async () => { for (const d of [12, 8, 5, 3, 1.6]) { D.walkTo(uid, d); await fr(5); } });
      await phase('through it', async () => { for (const d of [0.6, -0.6, -1.6, -3]) { D.walkTo(uid, d); await fr(8); } });
      return out; }, id);
    if (shot && !probe) await page.screenshot({ path: shot });
    if (probe) { const g = await page.evaluate(async (want) => { const w = (window as any).__wgpu; return { devices: w.devices, lost: w.lost, errors: w.errorCount, failed: w.failed.length, png: want ? await w.readCanvas() : '' }; }, !!shot); if (g.png) fs.writeFileSync(shot, Buffer.from(g.png, 'base64')); console.log('WebGPU', JSON.stringify({ ...g, png: undefined })); }
    console.log(id); for (const [k, v] of Object.entries(res)) console.log('  ', k.padEnd(20), JSON.stringify(v)); await page.close();
  }
} finally { await browser.close(); try { process.kill(-server.pid!, 'SIGTERM'); } catch { server.kill(); } }
