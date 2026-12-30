/**
 * What the full textures' arrival costs and where they are seen, at the new game's start: pipelines, programs and texture memory
 * before and after, the longest upload step, and each building material's nearest distance to the player.
 *   npx tsx tools/load/swap.ts --dist=dist [--backend=webgl|webgpu] [--quality=high] [--shots=dir] [--drop --mbit=25]
 */
import { chromium } from 'playwright';
import path from 'node:path'; import fs from 'node:fs';
import { startServer } from './server';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const GPU = arg('backend', 'webgl') === 'webgpu', SH = arg('shots', '');
const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: +arg('mbit', '0'), rttMs: 0 });
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, ...(GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])] });
const page = await b.newPage({ viewport: { width: SH ? 640 : 256, height: SH ? 360 : 144 } }); page.setDefaultTimeout(280_000);
await page.addInitScript('globalThis.__name = (f) => f; globalThis.__bandKeep = [];'); if (GPU) await page.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') });
await page.addInitScript({ path: path.join(import.meta.dirname, 'texCount.js') });
const errs: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || /GL_INVALID|WebGL:|wgpu/.test(m.text())) errs.push(m.text().slice(0, 200)); }); page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
const T0 = Date.now(), say = (m: string) => console.log(`[${((Date.now() - T0) / 1000).toFixed(0)} s] ${m}`);
// the stream is held (its files wait) until the scene has settled, so before and after differ only by the textures
let open!: () => void; const gate = new Promise<void>((r) => { open = r; });
const firsts = JSON.parse(fs.readFileSync(path.resolve(arg('dist', 'dist'), 'textures/first.json'), 'utf8')) as Record<string, { f?: number }>;
await page.route(/\.\d+\.ktx2$/, async (r) => { const m = /^\/(.+)\.\d+\.ktx2$/.exec(new URL(r.request().url()).pathname); if (m && firsts[m[1]]?.f) await gate; await r.continue(); });
await page.route(/\/textures\/interiors\/[^/]+\/\w+\.jpg$/, async (r) => { await gate; await r.continue(); });
await page.goto(`${srv.url}?quality=${arg('quality', 'high')}${GPU ? '' : '&webgl=1'}&seed=1974&time=13:00&timescale=0&autoq=0&adaptive=0&hud=0&sim=0&sound=0&warm=0&cam=-1.7,1.75,-16.5,-5,-4${arg('qs', '')}`);
await page.waitForFunction(() => (window as any).__T74?.interiors);
await page.evaluate(() => Promise.race([(window as any).__T74.whenIdle(), new Promise((r) => setTimeout(r, 90_000))])); say('idle');
await page.waitForTimeout(3000);
const state = () => page.evaluate(() => { const T = (window as any).__T74, R = T.renderer, i = R.info, B = R.backend, W = (window as any).__wgpu;
  return { textures: i.memory.textures, textureMB: +(window as any).__tex.mb().toFixed(1), peakMB: +(window as any).__tex.peak().toFixed(1), pipelines: R._pipelines?.caches?.size ?? null, programs: R._pipelines ? R._pipelines.programs.fragment.size : null, gpuPipelines: W ? W.sync.length + W.async.length : null, backend: B.isWebGPUBackend ? 'webgpu' : 'webgl2', fine: { ...T.fineTextures, steps: T.fineTextures.steps?.length } }; });
const shot = (n: string) => (SH ? page.screenshot({ path: path.join(SH, n) }) : null); if (SH) fs.mkdirSync(SH, { recursive: true });
console.log('before', JSON.stringify(await state())); await shot('first.png');
const dist = await page.evaluate(() => { const T = (window as any).__T74, out: Record<string, number> = {}, P = { x: -1.7, y: 1, z: -20 };
  T.scene.traverse((o: any) => { if (!o.isMesh || !/^ext_/.test(o.name) || o.isInstancedMesh) return; const p = o.geometry.attributes.position; if (!p?.array?.length) return; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; let m = 1e9;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + e[12] - P.x, y = p.getY(i) + e[13] - P.y, z = p.getZ(i) + e[14] - P.z, d = x * x + y * y + z * z; if (d < m) m = d; } out[o.name] = Math.min(out[o.name] ?? 1e9, +Math.sqrt(m).toFixed(1)); });
  return Object.entries(out).sort((a, b) => a[1] - b[1]); });
console.log('nearest m', JSON.stringify(dist)); say('stream opened'); open();
// the uploads go one a frame, and a software frame of the street takes 5 to 10 s: look at the sky meanwhile
const look = (pitch: number) => page.evaluate((p) => (window as any).__T74.fly.set(-1.7, 1.75, -16.5, (-5 * Math.PI) / 180, p), pitch); await look(1.5);
if (process.argv.includes('--drop')) { // the connection is lost for 10 s in the middle of the stream
  await page.waitForTimeout(1500); srv.setDown(true); const cut = srv.hits.filter((h) => !h.done).length; await page.waitForTimeout(10_000); srv.setDown(false); say(`connection back; ${cut} files were cut off`);
}
for (let k = 0, last = -1, still = 0; still < 20; k++) {
  const f = await page.evaluate(() => (window as any).__T74.fineTextures); if (f.queued > 0 && f.done + f.broken >= f.queued) break;
  if (/finetex=0/.test(arg('qs', '')) && k > 10) break; // the control: same waits and looks, no full textures
  still = f.done === last ? still + 1 : 0; last = f.done; if (k % 4 === 0) say(`${JSON.stringify({ ...f, steps: f.steps?.length })} waiting files ${srv.hits.filter((h) => !h.done).length}`); await page.waitForTimeout(5000);
}
await look((-4 * Math.PI) / 180); await page.waitForTimeout(12_000); say('all in');
console.log('after ', JSON.stringify(await state())); await shot('full.png');
const steps = await page.evaluate(() => (window as any).__T74.fineTextures.steps as [string, number, number, number][]);
if (steps?.length) { const ms = steps.map((x) => x[3]).sort((a, b) => a - b), MB = steps.reduce((n, x) => n + x[2], 0) / 1e6, sum = ms.reduce((a, b) => a + b, 0);
  console.log(`steps ${steps.length}, ${MB.toFixed(0)} MB, median ${ms[ms.length >> 1]} ms, longest ${ms.at(-1)} ms, over 2 ms: ${ms.filter((x) => x > 2).length}, ${(sum / MB).toFixed(2)} ms per MB`);
  console.log([...steps].sort((a, b) => b[3] - a[3]).slice(0, 8).map((x) => `  ${x[3]} ms ${(x[2] / 1e6).toFixed(1)} MB ${x[0]} #${x[1]}`).join('\n')); if (arg('steps', '')) fs.writeFileSync(arg('steps', ''), steps.map((x) => x.join('\t')).join('\n')); }
console.log('biggest', (await page.evaluate(() => (window as any).__tex.big(12))).join(' | '));
// WebGPU can read compressed textures back: the first few that traded places must hold exactly their file's top level
if (GPU) console.log('read back', JSON.stringify(await page.evaluate(async () => {
  const W = window as any, dev = W.__T74.renderer.backend.device, out: unknown[] = [];
  for (const k of W.__bandKeep) { const w = k.top.width, h = k.top.height, row = k.top.data.byteLength / Math.ceil(h / 4), pad = Math.ceil(row / 256) * 256, rows = Math.ceil(h / 4);
    const buf = dev.createBuffer({ size: pad * rows, usage: 1 | 8 }), e = dev.createCommandEncoder(); e.copyTextureToBuffer({ texture: k.gpu }, { buffer: buf, bytesPerRow: pad, rowsPerImage: rows }, { width: w, height: h }); dev.queue.submit([e.finish()]); await buf.mapAsync(1);
    const got = new Uint8Array(buf.getMappedRange()); let bad = 0; for (let y = 0; y < rows; y++) for (let x = 0; x < row; x++) if (got[y * pad + x] !== k.top.data[y * row + x]) bad++; out.push(`${k.name} ${w}x${h}: ${bad} of ${k.top.data.byteLength} bytes differ`); }
  return out; }), null, 1));
console.log('errors', errs.length, errs.slice(0, 4)); await b.close(); srv.stop(); process.exit(0);
