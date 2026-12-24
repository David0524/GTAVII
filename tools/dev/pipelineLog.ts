/**
 * Which render pipelines (programs) get created after title-ready, by object and material: finds the first-use
 * compiles a warm-up missed. Wraps backend.createRenderPipeline in the page.  npx vite build && npx tsx tools/dev/pipelineLog.ts
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import net from 'node:net';
const ROOT = '/home/user/GTAVII';
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const has = (n: string) => `(window.__T74?.load.marks ?? []).some(([m]) => m === '${n}')`;
try {
  const page = await browser.newPage({ viewport: { width: 932, height: 430 } });
  page.setDefaultTimeout(300_000);
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=low&fresh=1`);
  await page.waitForFunction(has('title-ready'));
  await page.evaluate(() => {
    const P = (window as any).__T74.renderer._pipelines, orig = P.backend.createRenderPipeline.bind(P.backend);
    (window as any).__pipes = [];
    P.backend.createRenderPipeline = (ro: any, promises: any) => {
      const t0 = performance.now(); const r = orig(ro, promises);
      let o = ro.object, path = []; while (o && path.length < 4) { path.push(o.name || o.type); o = o.parent; }
      (window as any).__pipes.push({ at: +(t0 / 1000).toFixed(1), ms: +(performance.now() - t0).toFixed(0), async: !!promises, mat: `${ro.material.type}:${ro.material.name}`, obj: path.join('<'), geo: `${ro.object.geometry?.type}:${ro.object.geometry?.attributes?.position?.count}`, ud: JSON.stringify(ro.object.userData).slice(0, 80), parent: JSON.stringify(ro.object.parent?.userData ?? {}).slice(0, 80), tex: !!ro.material.map, transp: ro.material.transparent, layers: ro.object.layers.mask, pass: ro.context?.depth === false ? 'nodepth' : ro.context?.isShadow ? 'shadow' : (ro.camera?.isPerspectiveCamera ? 'persp' : ro.camera?.type) });
      return r;
    };
  });
  await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim().startsWith('New game'))!.click());
  await page.waitForFunction(has('characters'));
  await page.waitForTimeout(20_000);
  const r = await page.evaluate(() => ({ pipes: (window as any).__pipes, marks: (window as any).__T74.load.marks.map(([n, t]: [string, number]) => `${n} ${(t / 1000).toFixed(1)}`).join(' | ') }));
  console.log(r.marks);
  for (const p of r.pipes) console.log(JSON.stringify(p));
} finally { await browser.close(); try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* */ } }
