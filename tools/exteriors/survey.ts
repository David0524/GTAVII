/** The Madison Square finish-line views (docs/exteriors/MADISON_SQ_DONE.md) in the running game, one page load per time of
 *  day: every camera stands where a player can. No staging: the sim runs, nothing is hidden or moved.
 *    [VIEWS=other_area.json] [OUT=folder] [PORT=n] npx tsx tools/exteriors/survey.ts [high|ultra] [name,name…] [q]   from a built tree; writes shots/exteriors/survey/<name>_<tier>.jpg */
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
type View = { at: [number, number, number]; to: [number, number, number] };
export const GROUPS: { time: string; weather: string; views: Record<string, View> }[] = process.env.VIEWS ? JSON.parse(fs.readFileSync(process.env.VIEWS, 'utf8')) : [
  { time: '19:20', weather: 'clear', views: { metgold: { at: [20, 1.7, -37], to: [160, 74, -95] }, metgold2: { at: [-14, 1.7, -112], to: [160, 70, -105] }, prow: { at: [8, 1.7, -62], to: [6, 24, 0] }, skyline: { at: [-16, 1.7, -135], to: [2, 34, -5] } } },
  { time: '21:50', weather: 'clear', views: { metnight: { at: [20, 1.7, -37], to: [160, 74, -95] }, prown: { at: [8, 1.7, -62], to: [6, 24, 0] }, fifthdnn: { at: [-24, 1.7, 30], to: [-40, 22, 110] }, door14n: { at: [-78.7, 1.7, -20.4], to: [-81, 1.5, -14] }, wun: { at: [-22, 1.7, -33], to: [-46, 11, -16] }, row23n: { at: [-90, 1.7, -36], to: [-93, 8, -16] }, pennn: { at: [-868.4, 1.7, -719.5], to: [-864, 2.6, -727.5] }, shops23: { at: [-90, 1.7, -41.8], to: [-104, 2.2, -45.6] } } },
  { time: '18:00', weather: 'rain', views: { wet: { at: [-22, 1.7, -33], to: [-60, 5, -30] } } },
  { time: '12:00', weather: 'clear', views: { metdoor: { at: [136, 1.7, -88], to: [149, 4.2, -95.5] }, metwalk: { at: [146.2, 1.7, -58], to: [147.6, 3.2, -95] }, hydrant: { at: [-55.4, 1.5, -26.2], to: [-52.1, 0.3, -21.56] }, metpark: { at: [60, 1.7, -60], to: [165, 78, -95] }, metwide: { at: [-34, 1.7, -75], to: [150, 62, -120] }, metup: { at: [128, 1.7, -62], to: [152, 40, -100] }, lotline: { at: [-8, 1.7, 20], to: [-50, 24, 95] }, roofs: { at: [-30, 62, 0], to: [-60, 20, 120] }, roofsn: { at: [40, 70, -20], to: [-60, 15, -180] }, proww: { at: [-34, 1.7, -40], to: [4, 30, 8] }, prow12: { at: [8, 1.7, -62], to: [6, 24, 0] }, fifthdn: { at: [-24, 1.7, 30], to: [-40, 22, 110] }, north26: { at: [18, 1.7, -150], to: [30, 34, -300] }, trash: { at: [-84, 1.7, -24.5], to: [-104, 0.6, -20.8] }, trash2: { at: [-29, 1.7, 22], to: [-31.5, 0.5, 8] }, door14: { at: [-78.7, 1.7, -19.6], to: [-78.9, 1.4, -14] }, door18: { at: [-92.0, 1.7, -19.4], to: [-92.0, 1.4, -14] }, look14: { at: [-79.0, 1.65, -13.2], to: [-78.8, 1.6, -30] }, lot: { at: [62, 1.7, -30], to: [88, 7, -8] }, lotbway: { at: [38, 1.7, 2], to: [72, 7, 6] }, fifthrow: { at: [-22, 1.7, 14], to: [-33, 7, 14] }, fifthup: { at: [-27, 1.7, 48], to: [-33, 9, 5] }, e23row: { at: [112, 1.7, -30], to: [116, 9, -16] }, e23east: { at: [84, 1.7, -21], to: [125, 6, -16] }, w23n: { at: [-112, 1.7, -28], to: [-116, 8, -47] }, no40: { at: [-112, 1.7, -36], to: [-122, 14, -16] }, bway24: { at: [-58, 1.7, -118], to: [-100, 14, -127] }, row23: { at: [-90, 1.7, -36], to: [-93, 8, -16] }, row23w: { at: [-68, 1.7, -24.5], to: [-104, 5, -16] }, penn: { at: [-868.4, 1.7, -719.5], to: [-864, 2.6, -727.5] }, trees: { at: [62, 1.7, -92], to: [20, 6, -60] }, busy: { at: [-52, 1.7, -42.5], to: [-100, 2.2, -43.5] }, curb: { at: [-58, 1.5, -20.5], to: [-70, 0.9, -28] } } },
];
const tier = process.argv[2] ?? 'high', only = process.argv[3]?.split(',') ?? null, extra = process.argv[4] ?? '', PORT = +(process.env.PORT ?? 8798), OUT = process.env.OUT ?? 'shots/exteriors/survey';
fs.mkdirSync(OUT, { recursive: true });
const FRAMES = [1, 2, 3].slice(0, +(process.env.FRAMES ?? 3)); // FRAMES=1 for a quick look
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); await new Promise((r) => setTimeout(r, 4000));
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const g of GROUPS) {
    const vs = Object.entries(g.views).filter(([n]) => !only || only.includes(n)); if (!vs.length) continue;
    const pose = (v: View) => { const [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y; return [x, +y.toFixed(2), z, +(-Math.atan2(dx, -dz) * 180 / Math.PI).toFixed(1), +(Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI).toFixed(1)]; };
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(1_200_000);
    await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${g.time}&weather=${g.weather}&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&cam=${pose(vs[0][1]).join(',')}${extra ? '&' + extra : ''}`);
    await p.waitForFunction('window.__T74');
await p.evaluate(`window.__T74.renderer.domElement.id = 'surveycv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#surveycv{visibility:visible!important}' }); // the HUD off, as photo mode would
    for (const [name, v] of vs) {
      await p.evaluate(`window.__T74.setCamera(${pose(v).join(',')})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(+(process.env.SETTLE ?? 15000));
      // every front that is due stands: the count hasn't moved for 10 s and no merge is waiting
      await p.waitForFunction(`(() => { const h = window.__T74.world.heroes; if (!h) return true; const n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && h.heroIds.size > 0 && performance.now() - w.t > 10000; })()`, null, { timeout: 300000, polling: 1000 }).catch(() => console.log('fronts still loading in', name));
      const n0 = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames > ${n0 + 5}`);
      // three frames a few seconds of street life apart, to pick one without a truck across the lens (say so in the caption)
      for (const k of FRAMES) { await p.screenshot({ path: `${OUT}/${name}_${tier}${k === 1 ? '' : `_${k}`}.jpg`, type: 'jpeg', quality: 88, timeout: 600_000 }); if (k < FRAMES.length) { await p.waitForTimeout(9000); const n = await p.evaluate('window.__T74.drawnFrames') as number; await p.waitForFunction(`window.__T74.drawnFrames > ${n + 8}`); } } // what exteriors draw here (index runs, before culling) beside the whole frame's count, shadow passes included
      const load = await p.evaluate(`(() => { const t = window.__T74, i = t.renderer.info.render; let ext = 0, cast = 0; t.scene.traverse((o) => { if (!o.isMesh || !o.geometry.index) return; let q = o, v = true, mine = false; while (q) { v = v && q.visible; mine = mine || (q.name || '').startsWith('exteriors'); q = q.parent; } if (!v || !mine) return; const n = Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; if (o.name === 'ext_caster') cast += n; else ext += n; }); return 'exteriors ' + Math.round(ext / 1000) + 'k tris, casters ' + Math.round(cast / 1000) + 'k; frame ' + Math.round(i.triangles / 1000) + 'k tris, ' + i.drawCalls + ' draws'; })()`).catch((e) => String(e).slice(0, 160));
      console.log(name, tier, g.time, g.weather, pose(v).join(','), '|', load);
    }
    await p.close();
  }
} finally { await b.close(); process.kill(-srv.pid!); }
