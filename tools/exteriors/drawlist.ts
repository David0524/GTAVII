/** Who draws what at a spot: draw calls of one frame by the object's name and by the camera (eye, shadow passes), the longest lists first.
 *    npx tsx tools/exteriors/drawlist.ts <dist> 'name=x,z,yaw;…' [tier] */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [dist, list, tier = 'high'] = process.argv.slice(2), PORT = 8859;
const SPOTS = list.split(';').map((q) => { const [n, p] = q.split('='), [x, z, yaw] = p.split(',').map(Number); return { n, x, z, yaw }; });
const srv = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 500)); }
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`); const pose = (s: typeof SPOTS[0]) => [s.x, +(heightAt(s.x, s.z) + 1.85).toFixed(2), s.z, s.yaw, 2];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&time=13:00&weather=clear&story=0&cam=${pose(SPOTS[0]).join(',')}`); await p.waitForFunction('window.__T74');
  for (const s of SPOTS) {
    const v = await p.evaluate(async (q) => { const T = (globalThis as any).__T74, R = T.renderer, sleep = (n: number) => new Promise((r) => setTimeout(r, n)); T.setCamera(...q); await Promise.race([T.whenIdle(), sleep(90_000)]); await sleep(20_000);
      const by = new Map<string, number>(), old = R.renderObject, d0 = T.drawnFrames; let on = 0; const per = new Map<number, number>();
      R.renderObject = function (o: any, scene: any, cam: any, ...rest: any[]) { let u = o, path = o.name || o.type; for (let k = 0; k < 6 && u.parent && u.parent.type !== 'Scene'; k++) { u = u.parent; if (u.name) path = `${u.name}/${path}`; } const c = cam.isOrthographicCamera ? 'shadow' : 'eye', key = `${c} ${path.replace(/[0-9a-f]{8,}|-?\d+(\.\d+)?/g, '#')}`; by.set(key, (by.get(key) ?? 0) + 1); on++; per.set(T.drawnFrames, (per.get(T.drawnFrames) ?? 0) + 1); return old.call(this, o, scene, cam, ...rest); };
      while (T.drawnFrames < d0 + 24) await sleep(50); const n = T.drawnFrames - d0; R.renderObject = old; const I = R.info.render; return { n, on, per: [...per.values()], draws: I.drawCalls, list: [...by].sort((a, c) => c[1] - a[1]).slice(0, 14) }; }, pose(s) as number[]);
    console.log(`\n== ${s.n}: ${(v.on / v.n).toFixed(0)} a frame, each frame ${v.per.join(' ')}`); for (const [k, c] of v.list) console.log((c / v.n).toFixed(1).padStart(7), k);
  }
} finally { await b.close(); process.kill(-srv.pid!); }
