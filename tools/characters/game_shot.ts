/**
 * The real game at a viewpoint (Vite dev server, own process group): on foot or a free camera, the clock frozen, then a
 * PNG plus renderer.info and the crowd renderer's own stats (object 'crowd', userData.crowdStats) after it settles.
 *   npx tsx tools/characters/game_shot.ts --at x,z,headingDeg --time 17:30 --out shot.png [--quality high] [--settle 20000]
 *   [--cam x,y,z,yaw,pitch] [--root other/checkout] [--extra k=v&k2=v2]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(arg('root', path.resolve(import.meta.dirname, '../..')));
const out = arg('out', 'game.png');

async function main() {
  const port = 5600 + Math.floor(Math.random() * 300);
  const server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  const kill = () => { try { process.kill(-server.pid!, 'SIGKILL'); } catch { /* gone */ } };
  process.on('exit', kill); process.on('SIGINT', () => { kill(); process.exit(1); }); process.on('SIGTERM', () => { kill(); process.exit(1); });
  await new Promise<void>((res, rej) => { const t = setTimeout(() => rej(new Error('vite did not start')), 60000); server.stdout!.on('data', (d) => { if (/Local:|ready in/i.test(String(d))) { clearTimeout(t); res(); } }); });
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +arg('w', '1600'), height: +arg('h', '900') }, deviceScaleFactor: 1 });
  const logs: string[] = [];
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.setDefaultTimeout(900000);
  const q = new URLSearchParams({ quality: arg('quality', 'high'), fresh: '1', title: '0', hud: '0', minimap: '0', timescale: '0', time: arg('time', '17:30'), ...(args.includes('--at') ? { at: arg('at', '') } : {}), ...(args.includes('--cam') ? { cam: arg('cam', ''), camrel: '1' } : {}), ...Object.fromEntries(new URLSearchParams(arg('extra', ''))), _tpl: arg('tpl', '60') });
  await page.goto(`http://localhost:${port}/?${q}`);
  await page.waitForFunction(() => (window as any).__T74, null, { timeout: 600000 });
  await page.evaluate(() => (window as any).__T74.whenIdle());
  // the crowd's templates arrive from a worker over seconds, the near ring after them
  // the engine adds the crowd after its shader warm-up (minutes in software GL): wait for it, then for its templates
  await page.waitForFunction(() => { let c: any = null; (window as any).__T74.scene.traverse((o: any) => { if (o.userData?.crowdStats) c = o.userData.crowdStats; }); return c && c.templatesReady >= +(new URLSearchParams(location.search).get('_tpl') ?? '1'); }, null, { timeout: 1200000, polling: 2000 }).catch(() => console.log('crowd did not appear'));
  await page.waitForTimeout(+arg('settle', '20000'));
  await page.evaluate(() => (window as any).__T74.frames.reset());
  await page.waitForTimeout(3000);
  const stats = await page.evaluate(() => {
    const t = (window as any).__T74, i = t.renderer.info.render; let crowd: any = null;
    const names: string[] = []; t.scene.traverse((o: any) => { if (o.userData?.crowdStats) crowd = { ...o.userData.crowdStats }; });
    for (const o of t.scene.children) names.push(`${o.type}:${o.name}`);
    if (!crowd) crowd = { sceneChildren: names.slice(0, 60) };
    return { backend: t.backend, frames: t.frames.summary(), drawCalls: i.drawCalls ?? i.calls, triangles: i.triangles, crowd };
  });
  await page.screenshot({ path: out });
  fs.writeFileSync(out.replace(/\.png$/, '.json'), JSON.stringify({ ...stats, logs: logs.slice(0, 50) }, null, 2));
  console.log('game_shot', out, JSON.stringify(stats).slice(0, 600));
  await browser.close();
  kill();
}
main().catch((e) => { console.error(e); process.exit(1); });
