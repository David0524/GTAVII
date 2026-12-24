/** Do the fronts pop when they change version? From the middle of Fifth Avenue, a front just at the change (90 m: LOD1 to LOD2; 260 m: LOD2 to the few quads)
 *  is photographed in both versions from one spot with traffic held still, and the two pictures are compared.
 *    npx tsx tools/exteriors/pop.ts <tier> [query]   from a built tree; writes shots/exteriors/survey/pop_<case>_{near,far,diff}.png */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [tier = 'high', extra = ''] = process.argv.slice(2), PORT = 8794, OUT = 'shots/exteriors/survey';
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 90; i++) { if (await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`); fs.mkdirSync(OUT, { recursive: true });
const CASES: { id: string; at: [number, number]; yaw: number; flag: 'mileShown' | 'farShown'; range: [number, number]; time: string }[] = [
  { id: 'mile_noon', at: [-26, -560], yaw: 180, flag: 'mileShown', range: [215, 330], time: '12:00' }, { id: 'far_noon', at: [-24, 130], yaw: 0, flag: 'farShown', range: [70, 125], time: '12:00' },
  { id: 'mile_night', at: [-26, -560], yaw: 180, flag: 'mileShown', range: [215, 330], time: '21:50' }, { id: 'far_night', at: [-24, 130], yaw: 0, flag: 'farShown', range: [70, 125], time: '21:50' }];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const c of CASES) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(1_200_000);
    await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${c.time}&weather=clear&seed=1974&autoq=0&asynclink=0&sim=0&look=hdr&cam=${c.at[0]},${(heightAt(...c.at) + 1.7).toFixed(2)},${c.at[1]},${c.yaw},6${extra ? '&' + extra : ''}`);
    await p.waitForFunction('window.__T74'); await p.addStyleTag({ content: 'body *{visibility:hidden!important}canvas{visibility:visible!important}' }); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(12000);
    await p.waitForFunction(`(() => { const h = window.__T74.world.heroes, n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && h.heroIds.size > 0 && performance.now() - w.t > 10000; })()`, null, { timeout: 300000, polling: 1000 }).catch(() => console.log('still loading'));
    // people and cars out of the picture: only the fronts may differ
    await p.evaluate(`(() => { const T = window.__T74, h = T.world.heroes; for (const o of T.scene.children) if (/traffic|vehicle|crowd|people|character|npc|pedestrian/i.test(o.name)) o.visible = false; h.updateNear = function () {}; window.__set = (v) => { let n = 0; for (const q of h.heroes.values()) { const b = q.box ?? h.boxOf(q.id), d = Math.hypot(Math.max(b[0] - ${c.at[0]}, 0, ${c.at[0]} - b[1]), Math.max(b[2] - ${c.at[1]}, 0, ${c.at[1]} - b[3])); if (d > ${c.range[0]} && d < ${c.range[1]}) { q.${c.flag} = v; ${c.flag === 'mileShown' ? 'q.farShown = !v;' : ''} n++; } } return n; }; })()`);
    const shot = async (v: boolean, name: string) => { const n = await p.evaluate(`window.__set(${v})`), n0 = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames > ${n0 + 8}`); await p.screenshot({ path: `${OUT}/pop_${c.id}_${name}.png`, timeout: 600_000 }); return n; };
    await shot(false, 'near'); await p.waitForTimeout(30000); const n = await shot(true, 'far'); await shot(false, 'near'); // (the first shot only lets the street finish loading)
    console.log(c.id, 'fronts switched', n); await p.close();
  }
} finally { await b.close(); process.kill(-srv.pid!); }
