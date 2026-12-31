/** `changeover`: front and shell in one picture although all its blocks change together (a fault). `atRim`: a front over two blocks, one of them outside the full-detail
 *  radius or still loading: its shell part stands behind the front (known, far away).
 *  Is a modelled front ever drawn in the same picture as the plain house it replaces, or neither of them? Counts real draws (backend.draw), jumping across town.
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
  const T = (window as any).__T74, W = T.world, H = W.heroes, B = T.renderer.backend, S = ((window as any).__swap = { frames: 0, both: [] as string[], rim: [] as string[], hole: [] as string[], swaps: 0, seen: new Set<string>(), met: new WeakSet<object>() });
  let drawn = new Set<any>(), at = T.drawnFrames, now: [any, string[]][] = [], want: any[] = []; const draw = B.draw;
  B.draw = function (ro: any, info: any) {
    if (T.drawnFrames !== at) { at = T.drawnFrames; judge(); drawn = new Set(); now = groups().map(([g, ids]) => [g, [...ids]]); want = (H.merged?.group.children ?? []).filter((m: any) => m.visible && m.geometry.drawRange.count > 0 && !m.frustumCulled || (m.visible && m.geometry.drawRange.count > 0 && S.met.has(m))); }
    if (ro.camera === T.camera) for (let o = ro.object; o; o = o.parent) drawn.add(o);
    return draw.call(this, ro, info);
  };
  /** every group that stands for fronts, with the ids in it: single ones, and merged sets */
  const groups = () => { const g: [any, Iterable<string>][] = []; for (const h of H.heroes.values()) if (h.group) g.push([h.group, [h.id]]); const up = (id: any) => { const h = H.heroes.get(id); return h?.group?.visible && !h.behind; }; if (H.next?.set) g.push([H.next.set.group, [...H.next.ids].filter((id: any) => H.heroes.get(id)?.pending !== undefined) as string[]]); if (H.merged?.group) g.push([H.merged.group, [...H.heroIds].filter(up) as string[]]); return g; };
  const judge = () => {
    S.frames++; for (const m of want) if (!drawn.has(m)) S.hole.push(`${at} ${m.name || m.userData.key}`); for (const m of H.merged?.group.children ?? []) if (drawn.has(m)) S.met.add(m);
    const on = new Set<string>(); for (const [g, ids] of now) if (drawn.has(g)) for (const id of ids) on.add(id);
    for (const id of on) if (!S.seen.has(id)) { S.seen.add(id); S.swaps++; }
    for (const c of W.chunks.values()) if (c.lod1 && drawn.has(c.lod1)) for (const id of c.heroCut ?? []) if (on.has(id)) (([...H.heroes.get(id)?.chunks ?? []] as string[]).some((k) => W.chunks.get(k)?.lod === 0 && k !== c.key) ? S.rim : S.both).push(`${at} ${c.key} ${id}`);
  };
});
for (const [i, s] of stops.entries()) {
  if (i) await p.evaluate((q) => (window as any).__T74.setCamera(...q), s.split(',').map(Number) as any);
  await p.waitForTimeout(+arg('wait', '60') * 1000);
  console.log(i, s, await p.evaluate(() => { const S = (window as any).__swap; return JSON.stringify({ frames: S.frames, fronts: S.swaps, changeover: S.both.length, pictures: new Set(S.both.map((b: string) => b.split(' ')[0])).size, atRim: S.rim.length, partsMissing: S.hole.length, inPictures: new Set(S.hole.map((b: string) => b.split(' ')[0])).size, missing: S.hole.slice(0, 3), first: S.both.slice(0, 3) }); }));
}
const n = await p.evaluate('__swap.both.length'); console.log(n ? 'FAIL' : 'PASS', n, 'times drawn together'); await b.close(); srv.stop(); process.exit(n ? 1 : 0);
