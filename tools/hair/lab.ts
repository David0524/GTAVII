/**
 * Hair close-ups from the characters test page (the real Character build, the engine's own day and night light), several
 * views a load. Heads are shot side by side in parallel pages.
 *   npx vite --port 5711 --strictPort --bypass-lock &     npx tsx tools/hair/lab.ts --ids mi_sook_baek,delphine_moore --out /tmp/x.png [--views front,q,side,back] [--atmo day|night] [--px 480] [--q "extra=1"]
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ids = arg('ids', 'mi_sook_baek,delphine_moore,nick_varelas,bernard_ostrow').split(','), views = arg('views', 'front,q,side,back').split(','), px = +arg('px', '480'), out = arg('out', '/tmp/hair.png'), atmos = arg('atmo', 'day').split(','), dist = +arg('dist', '1'), fov = +arg('fov', '0'), up = +arg('up', '0.05'), GPU = args.includes('--webgpu');
const YAW: Record<string, number> = { front: 0, q: 40, side: 90, qb: 140, back: 180, top: 0 }, LEAD: Record<string, string> = { teddy_arce: 'teddy', delphine_moore: 'delphine', nick_varelas: 'nick' };
const browser = await chromium.launch({ args: [...(GPU ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now();
const rows = await Promise.all(atmos.flatMap((atmo) => ids.map(async (id) => {
  const page = await browser.newPage({ viewport: { width: px, height: Math.round(px * 1.25) } }); page.on('pageerror', (e) => { console.log(id, 'ERR', e.message.slice(0, 300)); process.exit(1); }); page.on('console', (m) => { if (/error|groom|hair/i.test(m.type() + m.text())) console.log(id, m.text().slice(0, 400)); if (/ReferenceError|TypeError|SyntaxError/.test(m.text())) process.exit(1); });
  await page.addInitScript('globalThis.__name = (f) => f'); if (GPU) await page.addInitScript({ path: 'tools/faces/wgpuProbe.js' });
  const hero = LEAD[id], url = `http://localhost:${arg('port', '5711')}/?characters=1${GPU ? '' : '&webgl=1'}&t=0.3&atmo=${atmo}&noktx=1&${hero ? `scene=leads&focus=${['teddy', 'delphine', 'nick'].indexOf(hero)}` : `scene=cast&ids=char.${id}`}&zoom=head&cine=1&${arg('q', '')}`;
  await page.goto(url, { timeout: 120000 }); await page.waitForFunction(() => (window as any).__CHAR?.ready && (window as any).__charLab, null, { timeout: 110000 });
  const fs_: string[] = [];
  for (const v of views) {
    const f = `${out}.${atmo}.${id}.${v}.png`;
    const info = await page.evaluate(async ({ yaw, top, dist, hero, fov, up }) => {
      const L = (window as any).__charLab, c = L.chars.find((x: any) => x.object.visible), h = c.jointWorld('Head'), a = yaw * Math.PI / 180, D = dist + 0.08, cam = L.camera; void hero;
      cam.fov = fov || 2 * Math.atan(0.21 / dist) * 180 / Math.PI; cam.position.set(h.x + Math.sin(a) * D, h.y + up + (top ? 0.75 * dist : 0), h.z + Math.cos(a) * D * (top ? 0.7 : 1)); cam.lookAt(h.x, h.y + up, h.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      for (let i = 0; i < 3; i++) { L.draw(); await new Promise((r) => setTimeout(r, 60)); }
      const g = c.meshes.filter((m: any) => /^hairGroom/.test(m.name)).map((m: any) => { const s = new Set<any>(); for (const a of Object.values(m.geometry.attributes) as any[]) s.add(a.data?.array ?? a.array); let b = m.geometry.index.array.byteLength; for (const x of s) b += x.byteLength; return (b / 1024).toFixed(0); }); return `KB ${g.join('/')} ` + c.meshes.map((m: any) => `${m.name || '?'}:${Math.round((m.geometry.index?.count ?? 0) / 3)}${m.visible ? '' : '-'}`).join(' ');
    }, { yaw: YAW[v], top: v === 'top', dist, hero: hero ?? '', fov, up });
    if (v === views[0]) console.log(id, atmo, info); if (GPU) fs.writeFileSync(f, Buffer.from(await page.evaluate(() => (window as any).__wgpu.readCanvas()) as string, 'base64')); else await page.screenshot({ path: f, timeout: 120000 }); fs_.push(f);
  }
  await page.close(); return fs_;
})));
await browser.close();
execFileSync('python3', ['-c', 'import sys,json\nfrom PIL import Image\nr=json.loads(sys.argv[1]);I=[[Image.open(f).convert("RGB") for f in x] for x in r];w,h=I[0][0].size;o=Image.new("RGB",(w*len(I[0]),h*len(I)))\nfor y,x in enumerate(I):\n  for i,m in enumerate(x): o.paste(m,(i*w,y*h))\no.save(sys.argv[2])', JSON.stringify(rows), out]);
for (const f of rows.flat()) fs.unlinkSync(f); console.log(out, ((Date.now() - t0) / 1000).toFixed(0), 's');
