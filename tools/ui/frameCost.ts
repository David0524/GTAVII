/** What a switch in the address costs in a frame, in one room full of people: the same place and lens, the page loaded anew for each side, in turn A B B A.
 *    npx tsx tools/ui/frameCost.ts --a '&roomlight=0' --b '&roomlight=1' [--room interior.corwin_lobby] [--quality low] [--frames 150] --port 5281
 *  Software graphics: the share counts, not the milliseconds; work per pixel weighs more here than on a graphics card, so this is the hard side of the truth. */
import { chromium } from 'playwright'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, room = arg('--room', 'interior.corwin_lobby'), N = Number(arg('--frames', '150')), got: Record<string, number[]> = { A: [], B: [] };
const med = (l: number[]) => [...l].sort((x, y) => x - y)[l.length >> 1];
await withServer(async (base) => {
  for (const side of ['A', 'B', 'B', 'A']) {
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(600_000);
    await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;'); await p.goto(`${base}/?title=0&autoq=0&seed=1974&quality=${arg('--quality', 'low')}&look=hdr&time=21:00&timescale=0${side === 'B' ? arg('--b', '') : arg('--a', '')}`);
    await p.waitForFunction(() => { const T = (window as any).__T74; return T?.missions?.missions && T.interiors && (T.ui.cinema.playing || T.ui.state === 'play'); }, null, { polling: 1000 }); await p.evaluate(() => { const T = (window as any).__T74; if (T.ui.cinema.playing) T.ui.cinema.stop(true); T.missions.host.askWait = async () => false; if (T.missions.active) T.missions.abandon(); });
    await p.evaluate((r) => { void (window as any).__T74.interiors.ensure(r); }, room); await p.waitForFunction((r) => { const T = (window as any).__T74, D = T.interiors.streetDoors(r)[0]; if (!D) return false; T.player.teleport(D.x + D.into.x * 2.2, D.y + 0.05, D.z + D.into.z * 2.2, Math.atan2(-D.into.x, -D.into.z)); T.orbit.snap(T.player.pos, T.player.heading); return true; }, room, { polling: 1000 }); await p.waitForTimeout(40_000);
    const r = await p.evaluate(async (n) => { const T = (window as any).__T74, l: number[] = []; let t = performance.now(); for (let i = 0; i < n; i++) { const f = T.drawnFrames; await new Promise<void>((q) => { const go = () => (T.drawnFrames !== f ? q() : requestAnimationFrame(go)); go(); }); const u = performance.now(); l.push(u - t); t = u; } return { l, draws: T.renderer.info.render.drawCalls, tris: T.renderer.info.render.triangles, people: T.interiors.inside(T.player.pos.x, T.player.pos.y + 1, T.player.pos.z)?.interiorId ?? null }; }, N);
    got[side].push(...r.l); console.log(side, `median ${med(r.l).toFixed(1)} ms, ${r.draws} draws, ${r.tris} triangles, in ${r.people}`); await b.close();
  }
}); const A = med(got.A), B = med(got.B); console.log(`A ${A.toFixed(1)} ms, B ${B.toFixed(1)} ms: ${((B / A - 1) * 100).toFixed(1)} %`); process.exit(0);
