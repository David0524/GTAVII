/** Memory at a park view after a forced collection (vegetation stream): JS heap, array buffers, and what three has on the GPU by its own count.
 *   npx tsx tools/vegetation/heap.ts <port> <quality> [x,y,z,yaw,pitch] [extra query] */
import { chromium } from 'playwright';
const [port, quality, cam = '88,1.6,-160,176.2,1.3', q = ''] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&timescale=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&quality=${quality}&look=hdr&weather=clear&time=12:00&cam=${cam}${q}`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 }); await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(300_000)]);
await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return f && f.complete; })()`, null, { polling: 1000 }); await p.waitForTimeout(45_000);
const c = await p.context().newCDPSession(p), mb = (n: number) => +(n / 1048576).toFixed(1); for (let i = 0; i < 3; i++) { await c.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(1500); }
const h = await c.send('Runtime.getHeapUsage') as unknown as { usedSize: number; backingStorageSize?: number }, m = await p.evaluate('(() => { const i = window.__T74.renderer.info.memory; return JSON.parse(JSON.stringify(i)); })()');
console.log(quality, `heap ${mb(h.usedSize)} MB, buffers ${mb(h.backingStorageSize ?? 0)} MB`, JSON.stringify(m)); await b.close();
