/** Is a modelled front ever drawn in the same picture as the plain house it replaces, or neither of them? Counts real draws (backend.draw), jumping across town.
 *  npx tsx tools/dev/swapWatch.ts --dist=dist [--tier=low] [--exe=chrome]      (WebGL2) */
import path from 'node:path'; import { chromium } from 'playwright'; import { startServer } from '../load/server';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, exe = arg('exe', '');
const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 1000, rttMs: 1 });
const b = await chromium.launch({ ...(exe ? { executablePath: path.resolve(exe) } : {}), args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
const stops = ['-29,3,-42,75,2', '-452,6,-1120,20,2', '-560,3,-880,0,3', '-640,3,14,80,4', '-29,3,-42,75,2'];
await p.goto(`${srv.url}?webgl=1&quality=${arg('tier', 'low')}&title=0&hud=0&sound=0&seed=1974&autoq=0&adaptive=0&peds=0&maxveh=0&time=13:00&cam=${stops[0]}`);
await p.waitForFunction('window.__T74 && __T74.world?.heroes && __T74.renderer?.backend');
await p.evaluate(() => {
  const T = (window as any).__T74, W = T.world, H = W.heroes, B = T.renderer.backend, S = ((window as any).__swap = { frames: 0, both: [] as string[], swaps: 0, seen: new Set<string>() });
  let drawn = new Set<any>(), at = T.drawnFrames; const draw = B.draw;
  B.draw = function (ro: any, info: any) {
    if (T.drawnFrames !== at) { at = T.drawnFrames; judge(); drawn = new Set(); }
    if (ro.camera === T.camera) for (let o = ro.object; o; o = o.parent) drawn.add(o);
    return draw.call(this, ro, info);
  };
  /** every group that stands for fronts, with the ids in it: single ones, and merged sets */
  const groups = () => { const g: [any, Iterable<string>][] = []; for (const h of H.heroes.values()) if (h.group) g.push([h.group, [h.id]]); const up = (id: string) => { const h = H.heroes.get(id); return h?.group?.visible && !h.behind && !h.mileShown; }; if (H.next?.set) g.push([H.next.set.group, [...H.next.ids].filter((id: any) => H.heroes.get(id)?.pending !== undefined && up(id)) as string[]]); if (H.merged?.group) g.push([H.merged.group, [...H.heroIds].filter(up as any) as string[]]); return g; };
  const judge = () => {
    S.frames++;
    const on = new Set<string>(); for (const [g, ids] of groups()) if (drawn.has(g)) for (const id of ids) on.add(id);
    for (const id of on) if (!S.seen.has(id)) { S.seen.add(id); S.swaps++; }
    for (const c of W.chunks.values()) if (c.lod1 && drawn.has(c.lod1)) for (const id of c.heroCut ?? []) if (on.has(id)) S.both.push(`${at} ${c.key} ${id}`);
  };
});
for (const [i, s] of stops.entries()) {
  if (i) await p.evaluate((q) => (window as any).__T74.setCamera(...q), s.split(',').map(Number) as any);
  await p.waitForTimeout(+arg('wait', '60') * 1000);
  console.log(i, s, await p.evaluate(() => { const S = (window as any).__swap; return JSON.stringify({ frames: S.frames, fronts: S.swaps, together: S.both.length, first: S.both.slice(0, 4) }); }));
}
const n = await p.evaluate('__swap.both.length'); console.log(n ? 'FAIL' : 'PASS', n, 'times drawn together'); await b.close(); srv.stop(); process.exit(n ? 1 : 0);
