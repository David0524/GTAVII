/**
 * Long-run leak check (batch 7, oversight: "actors and heap should be flat").
 * Built game, new game, then the player is moved every 30 s to a pedestrian ~200+ m away so the sim keeps streaming
 * people in and out (the churn that grew gameplay's actor registry by ~20 a minute before bf95c19e). Once a minute,
 * after a forced GC, it samples the retained JS heap, gameplay's actors by kind, sim peds and vehicles, scene objects,
 * GPU geometries/textures and FrameGuard errors, then fits a least-squares slope after the warm-up.
 *   npx vite build && npx tsx tools/dev/soak.ts [minutes=20] [out.json]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import net from 'node:net';

const ROOT = path.resolve(import.meta.dirname, '../..');
const MIN = Number(process.argv[2] ?? 20), OUT = process.argv[3], WARM = Math.min(5, Math.floor(MIN / 4));
const PORT = await new Promise<number>((res) => { const s = net.createServer(); s.listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => res(p)); }); });
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid!, 'SIGTERM'); } catch { /* gone */ } };
process.on('exit', stop);
for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* */ } await new Promise((r) => setTimeout(r, 500)); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
type Sample = { min: number; heapMB: number; pmMB: number; fullChunks: number; actors: Record<string, number>; actorsTotal: number; peds: number; vehicles: number; sceneObjects: number; geometries: number; textures: number; guardErrors: number; fps: number; audioResidentMB?: number; audioDecodedMB?: number; audioEvicted?: number };
const samples: Sample[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.addInitScript('globalThis.__name = (f) => f;'); // tsx keeps function names via a helper the page lacks
  page.setDefaultTimeout(600_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const t00 = Date.now(), prog = (m: string) => console.error(`[${((Date.now() - t00) / 1000).toFixed(0)} s] ${m}`);
  await page.goto(`http://localhost:${PORT}/?webgl=1&quality=low&time=12:30${process.env.SOAK_QS ?? ""}`, { waitUntil: 'domcontentloaded' }); prog('loaded');
  await page.waitForFunction(() => (window as any).__T74); prog('engine up');
  await page.evaluate(async () => {
    const T = (window as any).__T74, w = (ms: number) => new Promise((r) => setTimeout(r, ms));
    await Promise.race([T.whenIdle(), w(90_000)]);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter' })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter' }));
    await w(4000); for (let i = 0; i < 60 && T.screen !== 'play'; i++) { try { T.ui.cinema.seek(T.ui.cinema.tl.duration - 0.05); } catch { /* */ } await w(1000); }
  });
  prog('in play');
  // GEOTRACK=1: tag every geometry with the scene path it was added under, mark dispose(), and report the ones that left
  // the scene undisposed (grouped by owner, with their CPU bytes) — the batch 8 "geometries +2/min, objects flat" hunt
  const track = process.env.GEOTRACK === '1';
  if (track) await page.evaluate(() => {
    // hook the renderer's own geometry registry (what info.memory.geometries counts): every geometry first drawn after
    // this point is recorded with its object path and the scene it was drawn in; dispose() removes it
    const T = (window as any).__T74, geos = T.renderer._geometries, live = new Map<any, { tag: string; t: number }>();
    (window as any).__geo = live;
    const path = (o: any) => { const n: string[] = []; for (let p = o, k = 0; p && k < 5; p = p.parent, k++) n.push(p.name || p.type); return n.reverse().join('/'); };
    const upd = geos.updateForRender;
    geos.updateForRender = function (ro: any) {
      const g = ro.geometry;
      if (!this.has(g) && !live.has(g)) {
        const sc = ro.scene === T.scene ? 'main' : (ro.scene?.name || ro.scene?.type || '?');
        live.set(g, { tag: `${sc}:${path(ro.object)}:${g.type}`, t: performance.now() });
        const off = () => { live.delete(g); g.removeEventListener('dispose', off); }; g.addEventListener('dispose', off);
      }
      return upd.call(this, ro);
    };
  });
  // CYCLE=1: hop round the same four spots (picked on the first lap), so caches that only fill on new ground plateau
  // and anything still climbing is a leak
  const cycle = process.env.CYCLE === '1', spots: { x: number; y: number; z: number }[] = [];
  let hopN = 0;
  const hop = async () => {
    if (cycle && spots.length >= 4) {
      const s = spots[hopN++ % 4];
      return page.evaluate((s) => { const T = (window as any).__T74; T.player.teleport(s.x, s.y, s.z, Math.random() * Math.PI * 2); return true; }, s);
    }
    const ok = await hopFar(); hopN++;
    if (cycle) spots.push(await page.evaluate(() => { const p = (window as any).__T74.player.pos; return { x: p.x, y: p.y + 0.05, z: p.z }; }));
    return ok;
  };
  const hopFar = () => page.evaluate(() => {
    const T = (window as any).__T74, P = T.player.pos, peds = T.sim?.peds ?? [];
    const far = peds.filter((p: any) => Math.hypot(p.x - P.x, p.z - P.z) > 200 && Math.hypot(p.x - P.x, p.z - P.z) < 600);
    const p = far[Math.floor(Math.random() * far.length)]; if (!p) return false;
    const R = T.RAPIER, hit = T.physics.world.castRay(new R.Ray({ x: p.x, y: (p.y ?? 0) + 3, z: p.z }, { x: 0, y: -1, z: 0 }), 10, true);
    T.player.teleport(p.x, (p.y ?? 0) + 3 - (hit?.timeOfImpact ?? 3) + 0.05, p.z, Math.random() * Math.PI * 2); return true;
  });
  const sample = async (min: number): Promise<Sample> => {
    await page.evaluate(() => (globalThis as any).gc?.());
    const m = await cdp.send('Performance.getMetrics');
    const heap = m.metrics.find((x) => x.name === 'JSHeapUsedSize')!.value;
    const s = await page.evaluate(() => {
      const T = (window as any).__T74, actors: Record<string, number> = {};
      const reg = T.gameplay?.g?.actors as Map<string, { kind: string }> | undefined;
      if (reg) for (const a of reg.values()) actors[a.kind] = (actors[a.kind] ?? 0) + 1;
      let objs = 0; T.scene.traverse(() => { objs++; });
      const mem = T.renderer.info.memory ?? {};
      return { actors, actorsTotal: reg?.size ?? -1, peds: T.sim?.peds?.length ?? -1, vehicles: T.sim?.vehicles?.length ?? -1, sceneObjects: objs, geometries: mem.geometries ?? -1, textures: mem.textures ?? -1, guardErrors: T.frameGuard?.total ?? -1, fps: T.frames?.summary?.().fps ?? -1,
        // audio's bank (resident voice/effects PCM; audio asked for <= 22 MB of voice on the CYCLE soak)
        ...(() => { const b = T.audio?.bank?.stats; return b ? { audioResidentMB: +(b.residentBytes / 1048576).toFixed(1), audioDecodedMB: +(b.decodedBytes / 1048576).toFixed(1), audioEvicted: b.evicted } : {}; })() };
    });
    // performance.memory counts typed-array backing stores too (what the first-hour bot reads); CDP's heap does not
    const pm = await page.evaluate(() => { const T = (window as any).__T74; return { pm: ((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576, full: T.world?.stats?.full ?? -1 }; });
    if (track) {
      const g = await page.evaluate(() => {
        const live = (window as any).__geo as Map<any, { tag: string; t: number }>, T = (window as any).__T74;
        const inScene = new Set<any>(); T.scene.traverse((o: any) => { if (o.geometry) inScene.add(o.geometry); });
        const by: Record<string, { n: number; kb: number }> = {}; let n = 0, kb = 0;
        for (const [geo, v] of live) {
          if (inScene.has(geo)) continue;
          let b = geo.index?.array?.byteLength ?? 0; for (const a of Object.values(geo.attributes) as any[]) b += a.array?.byteLength ?? 0;
          const key = v.tag.replace(/[0-9a-f]{6,}|\d+(_\d+)*/g, '#'); const e = (by[key] ??= { n: 0, kb: 0 }); e.n++; e.kb += b / 1024; n++; kb += b / 1024;
        }
        return { n, live: live.size, mb: +(kb / 1024).toFixed(1), top: Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 10).map(([k, v]) => `${v.n}×${k} ${(v.kb / 1024).toFixed(1)}MB`) };
      });
      console.error(`  drawn-since-start ${g.live}, not in scene ${g.n} (${g.mb} MB): ${g.top.join(' | ')}`);
      console.error(`  orphans ${g.n} (${g.mb} MB): ${g.top.join(' | ')}`);
    }
    return { min, heapMB: +(heap / 1048576).toFixed(1), pmMB: +pm.pm.toFixed(1), fullChunks: pm.full, ...s };
  };
  const t0 = Date.now();
  for (let min = 0; min <= MIN; min++) {
    const s = await sample(min); samples.push(s);
    console.log(JSON.stringify(s));
    if (min === MIN) break;
    while (Date.now() - t0 < (min + 1) * 60_000) { const ok = await hop(); if (process.env.SOAK_VERBOSE) prog(`hop ${hopN} ${ok}`); await page.waitForTimeout(Math.min(30_000, Math.max(0, t0 + (min + 1) * 60_000 - Date.now()))); }
  }
} finally { await browser.close(); stop(); }

const slope = (k: (s: Sample) => number) => {
  const xs = samples.filter((s) => s.min >= WARM); const n = xs.length; if (n < 3) return NaN;
  const mx = xs.reduce((a, s) => a + s.min, 0) / n, my = xs.reduce((a, s) => a + k(s), 0) / n;
  return xs.reduce((a, s) => a + (s.min - mx) * (k(s) - my), 0) / xs.reduce((a, s) => a + (s.min - mx) ** 2, 0);
};
const fit = {
  warmupMinutes: WARM,
  heapMBPerMin: +slope((s) => s.heapMB).toFixed(3),
  pmMBPerMin: +slope((s) => s.pmMB).toFixed(3),
  actorsPerMin: +slope((s) => s.actorsTotal).toFixed(3),
  pedActorsPerMin: +slope((s) => s.actors.ped ?? 0).toFixed(3),
  sceneObjectsPerMin: +slope((s) => s.sceneObjects).toFixed(3),
  geometriesPerMin: +slope((s) => s.geometries).toFixed(3),
  texturesPerMin: +slope((s) => s.textures).toFixed(3),
};
console.log('FIT', JSON.stringify(fit));
if (OUT) writeFileSync(OUT, JSON.stringify({ samples, fit }, null, 1));
