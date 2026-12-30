/** WebGPU check of the park (vegetation stream): validation errors, failed pipelines and the fragment-input count of every
 *  shader, from a park camera.  npx tsx tools/vegetation/wgpu.ts <wgpuProbe.js> <quality> [seconds] [port] [out dir] [name|x,y,z,yaw,pitch|HH:MM|weather ...]
 *  With an out dir every view is also saved as a PNG: a clean error log says nothing about how the picture looks.
 *  (the probe is PERF's tools/perf/wgpuProbe.js; it also stands in for the canvas this container cannot present to) */
import { chromium } from 'playwright';
import fs from 'node:fs';
const [probe, quality, secs = '240', port = '5179', out = '', ...views] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.setDefaultTimeout(900_000);
await p.addInitScript({ path: probe });
await p.addInitScript(() => { const L: any[] = ((window as any).__SH = []), D = (window as any).GPUDevice.prototype, sm = D.createShaderModule, code = new WeakMap(); D.createShaderModule = function (d: any) { const m = sm.call(this, d); code.set(m, d.code); return m; };
  for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const f = D[k]; D[k] = function (d: any) { L.push([d.label, code.get(d.fragment?.module)]); return f.call(this, d); }; } });
p.on('console', (m) => { if (/wgpu|vegetation/i.test(m.text())) console.log('  ', m.text().slice(0, 300)); });
await p.goto(`http://localhost:${port}/?quality=${quality}&seed=1974&fresh=1&title=0&look=hdr&timescale=0&camfree=1&cam=19,1.7,-86,15,0&time=12:00&weather=clear&autoq=0&adaptive=0&hud=0&minimap=0`, { timeout: 300_000 });
await p.waitForFunction('window.__T74', null, { polling: 1000 }).catch(() => console.log('game did not start'));
const list = views.length ? views : ['a|19,1.7,-86,15,0', 'b|40.3,1.65,-141.2,0,22', 'c|1.8,1.3,-184,90,-8', 'd|123,1.6,-236,-60,-8'];
for (const v of list) {
  const [name, cam, time, weather] = v.split('|');
  await p.evaluate(`(() => { const T = window.__T74; if (!T) return; ${time ? `T.worldClock.minutes = ${+time.split(':')[0] * 60 + +time.split(':')[1]};` : ''} ${weather ? `T.worldClock.weather = '${weather}';` : ''} T.freeze(true); T.setCamera(${cam}); })()`);
  await p.waitForTimeout((+secs * 1000) / list.length);
  if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(await p.evaluate('window.__wgpu.readCanvas()') as string, 'base64')); console.log('saved', name); }
}
const r = await p.evaluate(() => { const W = (globalThis as any).__wgpu, seen = new Map<string, any>(), mine = new Map<string, string>(), owner = new Map<string, string>();
  (window as any).__T74.scene.traverse((o: any) => { for (const m of [o.material].flat()) if (m) { owner.set(`${m.id}`, o.name || o.parent?.name); if (/^(tree:|vegetation)/.test(o.name)) mine.set(`${m.id}`, o.name); } });
  for (const [l, c] of (window as any).__SH) { if (!c) continue; const i = c.indexOf('fn main('), sig = c.slice(i, c.indexOf('->', i)), n = (sig.match(/@location/g) ?? []).length + (sig.match(/@builtin\(\s*(front_facing|sample_index|sample_mask)/g) ?? []).length; const k = l + '|' + n; seen.set(k, (seen.get(k) ?? 0) + 1); }
  let field: any; (window as any).__T74.scene.traverse((o: any) => { if (o.userData?.field) field = o.userData.field; });
  return { backend: (window as any).__T74.backend, lost: W.lost, errors: W.errorCount, first: W.errors.slice(0, 6), failed: W.failed.map((f: any) => [f.label, f.message.slice(0, 400)]), inter: W.interStage, park: [...seen].filter(([k]) => mine.has(k.split('|')[0].split('_').pop()!)).map(([k]) => `${k.split('|')[1]} ${mine.get(k.split('|')[0].split('_').pop()!)}`).sort((a, b) => parseInt(b) - parseInt(a)), parkMaterials: mine.size, failedOwners: W.failed.map((f: any) => owner.get(f.label.split('_').pop()) ?? '?'), veg: field?.stats }; });
console.log(quality, JSON.stringify(r, null, 1).slice(0, 7000)); await b.close();
