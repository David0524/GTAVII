/**
 * What the park costs a frame, by part and pass (vegetation stream, 2026-12-23): draws and triangles sent, counted inside the
 * backend's own draw call, so the city streaming in round the park does not blur them. Sun cascades are all redrawn every frame here
 * (?csmcache=0); in play the far ones refresh every 30 frames or so. Counts, not milliseconds: those are PERF's, on real GPUs.
 *   npx tsx tools/vegetation/cost.ts "<name>|x,y,z,yaw,pitch" ... [--port 5179] [--q "quality=ultra&time=12:00"]
 */
import { chromium } from 'playwright';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const port = opt('port', '5179'), q = opt('q', 'quality=ultra&look=hdr&time=12:00&weather=clear');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(1_200_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&timescale=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&csmcache=0&cam=${args[0].split('|')[1]}&${q}`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 });
await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return f && f.complete; })()`, null, { polling: 1000 });
for (const a of args) {
  const [name, cam] = a.split('|');
  await p.evaluate(`(() => { const T = window.__T74; T.freeze(true); T.setCamera(${cam}); })()`);
  await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(240_000)]); await p.waitForTimeout(4000);
  const out = await p.evaluate(`(async () => {
    const T = window.__T74, B = T.renderer.backend; let f = null; T.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; });
    const part = (o) => { let c = o; while (c && c.parent !== f.root) c = c.parent; if (!c) return 'the rest'; const n = c.name; return n === 'tree:impostors' ? 'impostors' : n === 'tree:shadow-proxies' ? 'shadow cards' : n.startsWith('tree:') ? 'trees ' + n.split(':').pop() : n.replace('vegetation:', ''); };
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const draw = B.draw, tally = {}; 
    await frame();
    B.draw = function (ro, info) {
      const g = ro.getDrawParameters(); if (g) {
        const cam = ro.camera, pass = cam.isOrthographicCamera ? 'sun ' + Math.round(cam.right - cam.left) + ' m' : cam === T.camera ? 'main' : 'other', k = part(ro.object) + '|' + pass;
        const t = (tally[k] ??= [0, 0]); if (ro.object.isBatchedMesh) { const o = ro.object; if (!o._multiDrawCount) return draw.call(this, ro, info); t[0]++; for (let i = 0; i < o._multiDrawCount; i++) t[1] += o._multiDrawCounts[i] / 3; } else { t[0]++; t[1] += (g.vertexCount / 3) * g.instanceCount; }
      }
      return draw.call(this, ro, info);
    };
    for (let i = 0; i < 4; i++) await frame();
    B.draw = draw;
    return { tally, stats: f.stats };
  })()`) as { tally: Record<string, [number, number]>; stats: Record<string, number> };
  const main = Object.keys(out.tally).filter((k) => k.endsWith('|main'));
  // frames drawn: the lawn is one draw a frame in the main pass
  const n = (out.tally['lawns|main']?.[0] ?? 2) / (out.stats.tufts ? 3 : 2);
  console.log(`== ${name}  (${n} frames, ${main.length} parts)  ${JSON.stringify(out.stats)}`);
  const sum: Record<string, [number, number]> = {};
  for (const [k, [d, t]] of Object.entries(out.tally).sort()) { const [o, ps] = k.split('|'); console.log(`${o.padEnd(16)} ${ps.padEnd(12)} draws ${(d / n).toFixed(1).padStart(7)}  tris ${Math.round(t / n).toString().padStart(9)}`); if (o === 'the rest') continue; const x = (sum[ps === 'main' ? 'park main' : 'park shadows'] ??= [0, 0]); x[0] += d / n; x[1] += t / n; }
  for (const [k, [d, t]] of Object.entries(sum)) console.log(`${k.padEnd(29)} draws ${d.toFixed(1).padStart(7)}  tris ${Math.round(t).toString().padStart(9)}`);
}
await b.close();
