/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue in the running game: every camera stands where a player can, the sim runs, nothing is
 *  hidden or moved but the HUD (survey.ts's way). From a built tree:
 *    npx tsx tools/exteriors/north_shots.ts <out dir> <HH:MM> <view,view…|all> [port] [tier] [extra query]
 *  Prints draws and triangles of the whole frame, and of exteriors' own meshes. */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
type P3 = [number, number, number];
export const VIEWS: Record<string, { at: P3; to: P3 }> = {
  deuce_east: { at: [-830, 1.7, -1538], to: [-640, 12, -1558] }, deuce_west: { at: [-640, 1.7, -1560], to: [-800, 13, -1545] },
  moon: { at: [-724, 1.7, -1537.5], to: [-738, 9, -1565] }, deuce_south: { at: [-748, 1.7, -1561], to: [-728, 9, -1534] }, moon_close: { at: [-731, 1.7, -1558], to: [-737, 2.6, -1566] },
  times: { at: [-655, 1.7, -1538], to: [-585, 42, -1573] }, busterm: { at: [-880, 1.7, -1561], to: [-1000, 14, -1520] }, bryant: { at: [-300, 1.7, -1538], to: [-185, 34, -1580] },
  library: { at: [-11, 1.7, -1435], to: [-70, 12, -1468] }, fifth: { at: [-11, 1.7, -1190], to: [-40, 26, -1300] }, terminal: { at: [206, 1.7, -1538], to: [290, 22, -1588] }, commodore: { at: [440, 1.7, -1538], to: [330, 24, -1575] },
};
const [out, time, names, port = '8811', tier = 'high', extra = ''] = process.argv.slice(2), PORT = +port;
fs.mkdirSync(out, { recursive: true });
// one preview server per tree: use the one that is up (several of these can share it), or start our own
const up = async () => { try { return (await fetch(`http://localhost:${PORT}/data/world.json`)).ok; } catch { return false; } };
const srv = (await up()) ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let k = 0; k < 60 && !(await up()); k++) await new Promise((r) => setTimeout(r, 500));
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pose = (n: string) => { const v = VIEWS[n], [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y; return [x, +y.toFixed(2), z, +((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(1), +((Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI).toFixed(1)]; };
  const vs = names === 'all' ? Object.keys(VIEWS) : names.split(',');
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(600_000); p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (/exteriors|hero/i.test(m.text()) && m.type() !== 'log') console.log(m.type(), m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=clear&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&cam=${pose(vs[0]).join(',')}${extra ? '&' + extra : ''}`);
  await p.waitForFunction('window.__T74'); await p.evaluate(`window.__T74.renderer.domElement.id = 'surveycv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#surveycv{visibility:visible!important}' });
  for (const n of vs) {
    const t0 = Date.now(); await p.evaluate(`window.__T74.setCamera(${pose(n).join(',')})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(4000);
    await p.waitForFunction(`(() => { const h = window.__T74.world.heroes; if (!h) return true; const n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && performance.now() - w.t > 6000; })()`);
    const f0 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${f0 + 4}`);
    await p.screenshot({ path: `${out}/${n}_${time.replace(':', '')}.jpg`, type: 'jpeg', quality: 86, timeout: 300_000 });
    const load = await p.evaluate(`(() => { const t = window.__T74, i = t.renderer.info.render; let ext = 0, draws = 0; t.scene.traverse((o) => { if (!o.isMesh || !o.geometry.index) return; let q = o, v = true, mine = false; while (q) { v = v && q.visible; mine = mine || /^(ext|hero)/.test(q.name || ''); q = q.parent; } if (v && mine) { ext += Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; draws++; } }); return JSON.stringify({ calls: i.drawCalls ?? i.calls, tris: i.triangles, exteriorTris: Math.round(ext), exteriorDraws: draws }); })()`);
    console.log(n, time, tier, pose(n).join(','), load, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await b.close(); if (srv) process.kill(-srv.pid!); }
