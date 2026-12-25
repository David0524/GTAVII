/** Which mesh draws a pixel: hides halves of the scene until the pixel changes, down to one mesh.
 *    npx tsx tools/exteriors/whodraws.ts high x,h,z,tx,th,tz "u,v;u,v" [query]     (u, v: 0..1 of the picture; run from a built tree) */
import { chromium } from 'playwright'; import { spawn, execFileSync } from 'node:child_process';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
const [tier, cam, ptsA, extra = 'time=12:00&weather=clear'] = process.argv.slice(2), pts = ptsA.split(';').map((p) => p.split(',').map(Number)), PORT = 8796, W = 1280, H = 720, TMP = '/tmp/whodraws.png';
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true }); await new Promise((r) => setTimeout(r, 4000)); await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`);
const [x, h, z, tx, th, tz] = cam.split(',').map(Number), y = h + heightAt(x, z) + 0.15, dy = th + heightAt(tx, tz) + 0.15 - y, pose = [x, y.toFixed(2), z, (-Math.atan2(tx - x, z - tz) * 180 / Math.PI).toFixed(1), (Math.atan2(dy, Math.hypot(tx - x, tz - z)) * 180 / Math.PI).toFixed(1)].join(',');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(1_200_000);
  await p.goto(`http://localhost:${PORT}/?webgl=1&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&sim=0&timescale=0&${extra}&cam=${pose}`);
  await p.waitForFunction('window.__T74'); await p.evaluate(`window.__T74.setCamera(${pose})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(15000);
  const tick = () => p.evaluate(`new Promise((r) => { const n = window.__T74.drawnFrames; const i = setInterval(() => { if (window.__T74.drawnFrames > n + 2) { clearInterval(i); r(0); } }, 50); })`);
  const pic = async () => { await tick(); await p.screenshot({ path: TMP, timeout: 600_000 }); return JSON.parse(execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\ni=Image.open('${TMP}').convert('RGB')\nprint([list(i.getpixel((int(u*${W}),int(v*${H})))) for u,v in ${JSON.stringify(pts)}])`]).toString()) as number[][]; };
  const N = await p.evaluate(`(() => { const L = window.__L = []; window.__T74.scene.traverse((o) => { if (o.isMesh || o.isSprite || o.isPoints || o.isLine) { L.push(o); o.__m = o.layers.mask; } }); return L.length; })()`) as number;
  const base = await pic(); console.log('meshes', N, 'pixels', JSON.stringify(base)); const seen = new Map<string, number[][]>();
  const test = async (a: number, c: number) => { const k = `${a}-${c}`; let r = seen.get(k); if (!r) { await p.evaluate(`window.__L.forEach((o, i) => { o.layers.mask = i >= ${a} && i < ${c} ? 0 : o.__m; })`); r = await pic(); seen.set(k, r); } return r; };
  const go = async (a: number, c: number, q: number): Promise<void> => {
    const r = await test(a, c), d = Math.max(...r[q].map((v, i) => Math.abs(v - base[q][i]))); if (d < 10) return;
    if (c - a === 1) { console.log(`pixel ${q} ${JSON.stringify(base[q])} -> ${JSON.stringify(r[q])}:`, await p.evaluate(`(() => { const o = window.__L[${a}], n = []; for (let e = o; e; e = e.parent) n.push(e.name || e.type); return n.join(' < ') + ' | ' + (o.material?.name || o.material?.type) + ' | ' + (o.geometry?.index?.count ?? 0) / 3 + ' tris'; })()`)); return; }
    const m = (a + c) >> 1; await go(a, m, q); await go(m, c, q);
  };
  for (let q = 0; q < pts.length; q++) await go(0, N, q);
} finally { await b.close(); process.kill(-srv.pid!); }
