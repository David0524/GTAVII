/** Which merged set of fronts waits after a jump, and is anything missing in the picture? npx tsx tools/dev/setWait.ts --dist=dist [--tier=low] [--to=x,y,z,yaw,pitch] */
import path from 'node:path'; import { chromium } from 'playwright'; import { startServer } from '../load/server';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 1000, rttMs: 1 });
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.setDefaultTimeout(600_000); await p.addInitScript('globalThis.__name = (f) => f;');
await p.goto(`${srv.url}?webgl=1&quality=${arg('tier', 'low')}&fresh=1&title=0&hud=0&sound=0&seed=1974&autoq=0&adaptive=0&time=13:00&cam=${arg('from', '-29,3,-42,75,2')}`);
await p.waitForFunction('window.__T74 && __T74.drawnFrames > 5 && __T74.world.idle');
const look = () => p.evaluate(() => { const T = (window as any).__T74, H = T.world.heroes, N = H.next, c = T.camera.position, all = [...H.heroes.values()] as any[], near = all.filter((h) => { const q = h.box ?? H.boxOf(h.id); return Math.hypot(Math.max(q[0] - c.x, 0, c.x - q[1]), Math.max(q[2] - c.z, 0, c.z - q[3])) < 120; });
  const m = N && N.set.group.children as any[]; return JSON.stringify({ f: T.drawnFrames, all: all.length, in: H.heroIds.size, near: near.map((h) => [h.id, H.heroIds.has(h.id), h.pending]).slice(0, 8), next: N && { ids: N.ids.size, newOnes: [...N.ids].filter((id: any) => H.heroes.get(id)?.pending !== undefined).length, frames: N.frames, meshes: m.length, drawn: m.filter((o: any) => o.visible && o.geometry.drawRange.count > 0).length, shown: H.host.shown(N.set.group) }, build: !!H.nextBuild, idle: T.world.idle }); });
for (const [n, cam] of [['start', null], ['there', arg('to', '-452,6,-1120,20,2').split(',').map(Number)], ['back', arg('from', '-29,3,-42,75,2').split(',').map(Number)]] as [string, number[] | null][]) {
  if (cam) await p.evaluate((q) => (window as any).__T74.setCamera(...q), cam);
  for (let k = 0; k < +arg('looks', '8'); k++) { await p.waitForTimeout(10_000); console.log(n, k, await look()); }
}
await b.close(); srv.stop(); process.exit(0);
