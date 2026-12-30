/** Waits for the street sim's own cab to stop at a curb near a spot, then holds the street and shoots it from a few places on the sidewalk.
 *  Nothing is posed: the sim is stepped ahead without drawing until a cab picks up or drops off, then drawn and frozen.
 *    npx tsx tools/exteriors/taxi.ts <tier> <x0,x1,z0,z1> [time] [weather] [query] -> shots/exteriors/survey/taxi_<time>_<n>.jpg  (from a built tree) */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [tier = 'high', boxA = '-112,-60,-24,-17', time = '12:00', weather = 'clear', extra = ''] = process.argv.slice(2), box = boxA.split(',').map(Number), PORT = 8794, OUT = 'shots/exteriors/survey', D = Math.PI / 180;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); await new Promise((r) => setTimeout(r, 4000)); await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), cx = (box[0] + box[1]) / 2, cz = (box[2] + box[3]) / 2;
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(1_200_000); p.on('pageerror', (e) => console.log('page:', String(e).slice(0, 200)));
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=${weather}&seed=1974&autoq=0&look=hdr&cam=${cx},4,${cz - 12},180,0&${extra}`);
  await p.waitForFunction('window.__T74 && window.__T74.drawnFrames > 3'); await p.evaluate(`window.__T74.renderer.domElement.id = 'taxicv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#taxicv{visibility:visible!important}' }); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(15000);
  for (let shot = 1; shot <= 2; shot++) {
    type Cab = { id: number; x: number; z: number; y: number; yaw: number; state: string }; let cab = null as Cab | null;
    for (let k = 0; k < 60 && !cab; k++) cab = await p.evaluate(`(() => { const T = window.__T74, s = T.sim; T.freeze(true); const f = { x: ${cx}, z: ${cz} }; for (let i = 0; i < 900; i++) { s.update(1 / 30, f); if (i % 5) continue; const c = s.vehicles.find((v) => v.vclass === 'taxi' && (v.state === 'pickup' || v.state === 'dropoff') && v.speed < 0.05 && v.x > ${box[0]} && v.x < ${box[1]} && v.z > ${box[2]} && v.z < ${box[3]}); if (c) { const id = c.id; for (let j = 0; j < 45; j++) s.update(1 / 30, f); const q = s.vehicles.find((v) => v.id === id); /* (views are reused: find it again) */ if (!q || (q.state !== 'pickup' && q.state !== 'dropoff')) continue; return { id, x: q.x, y: q.y, z: q.z, yaw: q.yaw, state: q.state }; } } return null; })()`) as Cab | null;
    if (!cab) { console.log('no cab stopped here in 30 sim minutes'); break; }
    console.log('cab', JSON.stringify(cab));
    // from the roadway side at a pedestrian's height, front quarter; and from the sidewalk behind it
    const poses: [number, number, number, number, number, number][] = [[cab.x - 6.2, 1.55, cab.z - 5.2, cab.x + 0.6, 1.2, cab.z], [cab.x + 6.4, 1.6, cab.z - 4.6, cab.x - 1, 1.3, cab.z + 0.4], [cab.x + 6.5, 1.65, cab.z + 3.4, cab.x - 1.5, 1.0, cab.z]];
    for (let q = 0; q < poses.length; q++) {
      const [x, h, z, tx, th, tz] = poses[q], y = h + heightAt(x, z) + 0.05, yaw = -Math.atan2(tx - x, z - tz) / D, dy = th + heightAt(tx, tz) - y;
      await p.evaluate(`window.__T74.setCamera(${x},${y},${z},${yaw},${Math.atan2(dy, Math.hypot(tx - x, tz - z)) / D})`); await p.evaluate('window.__T74.whenIdle()'); const n = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames > ${n + (q ? 14 : 40)}`);
      const f = `${OUT}/taxi_${time.replace(':', '')}_${shot}${'abc'[q]}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 90, timeout: 600_000 }); console.log(f);
    }
    await p.evaluate(`(() => { const s = window.__T74.sim; for (let i = 0; i < 900; i++) s.update(1 / 30, { x: ${cx}, z: ${cz} }); })()`);
  }
} finally { await b.close(); process.kill(-srv.pid!); }
