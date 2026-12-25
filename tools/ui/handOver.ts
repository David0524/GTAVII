/** The first pictures the player owns: a scene's last second, then play. A picture as control comes, a second later and three later.
 *    npx tsx tools/ui/handOver.ts m01_opening --port 5281 --out DIR [--quality low] */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, id = a[0], OUT = path.resolve(arg('--out', 'shots/handover')); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(600_000);
  await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;'); await p.goto(`${base}/?title=0&quality=${arg('--quality', 'low')}&look=hdr${arg('--time', '') ? `&time=${arg('--time', '')}` : ''}`);
  await p.waitForFunction(() => { const T = (window as any).__T74; return T?.ui?.cinema?.host?.actors && (T.ui.cinema.playing || T.ui.state === 'play'); }, null, { polling: 500 }); await p.waitForTimeout(6000);
  if (!await p.evaluate((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.scene?.id === `cut.${s}`; }, id)) await p.evaluate((s) => { void (window as any).__T74.ui.playCutscene(s); }, id);
  await p.waitForFunction((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.scene?.id === `cut.${s}` && !c.holding; }, id, { polling: 200 }); await p.evaluate(() => { const c = (window as any).__T74.ui.cinema; c.seek(c.tl.duration - 9); });
  await p.waitForFunction(() => (window as any).__T74.ui.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { polling: 50 });
  for (const [n, w] of [['0', 0], ['1', 1000], ['3', 8000]] as const) { await p.waitForTimeout(w); await p.screenshot({ path: path.join(OUT, `${id}_${n}.png`) }); console.log(n, await p.evaluate(() => { const T = (window as any).__T74, r = (v: number) => +v.toFixed(2); return JSON.stringify({ man: [T.player.pos.x, T.player.pos.z].map(r), faces: r(T.player.heading), lens: T.camera.position.toArray().map(r), yaw: r(T.orbit.yaw), between: T.sim.peds.filter((q: any) => { const L = T.camera.position, M = T.player.pos, dx = M.x - L.x, dz = M.z - L.z, l2 = dx * dx + dz * dz, u = ((q.x - L.x) * dx + (q.z - L.z) * dz) / l2; return u > 0 && u < 0.95 && Math.hypot(q.x - L.x - dx * u, q.z - L.z - dz * u) < 0.6; }).length }); })); }
  await b.close();
}); process.exit(0);
