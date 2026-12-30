/** One tree from several distances, zoomed so it fills the same part of the picture: near, reduced and card versions side by side.
 *  npx tsx tools/vegetation/distances.ts <out dir> <port> <tree x,z,crown height> <bearing deg: where the camera stands, 0 = south> <d1,d2,...> "<query>" [HH:MM,HH:MM]
 *  Prints the mean color of the crown's middle. Same tree, light and exposure, so the numbers should agree. */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [out, port, tree, bearing, dists, q, times = '14:00'] = process.argv.slice(2), [tx, tz, th] = tree.split(',').map(Number), B = (+bearing * Math.PI) / 180, D = dists.split(',').map(Number); fs.mkdirSync(out, { recursive: true });
const at = (d: number) => [tx + Math.sin(B) * d, tz + Math.cos(B) * d];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 720 } }); p.setDefaultTimeout(1_200_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&timescale=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&sim=0&cam=${at(D[0])[0]},3,${at(D[0])[1]},0,0&time=${times.split(',')[0]}&weather=clear&${q}`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 }); await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
for (const t of times.split(',')) for (const d of D) {
  const [x, z] = at(d), [h, m] = t.split(':').map(Number), size = th * 1.25;
  await p.evaluate(`(() => { const T = window.__T74; T.freeze(true); T.worldClock.minutes = ${h * 60 + m}; T.setCamera(${x}, 2.6, ${z}, ${+bearing}, ${(Math.atan2(th * 0.5, d) * 180) / Math.PI}); const C = T.camera; C.zoom = Math.tan(C.fov * Math.PI / 360) / ${size / 2 / Math.hypot(d, th / 2)}; C.updateProjectionMatrix(); })()`);
  await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(240_000)]); await p.evaluate('(() => { const g = window.__T74.gi; if (g) g.slices = 999; })()'); await p.waitForTimeout(9000); await p.evaluate('(() => { const g = window.__T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await p.waitForTimeout(7000);
  const f = `${out}/${t.replace(':', '')}_${d}.png`; await p.screenshot({ path: f, timeout: 300_000 });
  console.log(t, d, 'm', 'zoom', (await p.evaluate('window.__T74.camera.zoom') as number).toFixed(1), execFileSync('python3', ['-I', '-c', `import sys,numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float);H,W,_=a.shape;c=a[int(.22*H):int(.5*H),int(.36*W):int(.64*W)].reshape(-1,3);g=c[(c[:,1]>c[:,2]*1.08)&(c[:,1]>=c[:,0]*.98)];l=g@[.2126,.7152,.0722]
print("rgb",g.mean(0).round(1),"L",l.mean().round(1),"dark tenth",np.percentile(l,10).round(1),"light tenth",np.percentile(l,90).round(1),"leaf share",round(len(g)/len(c),2))`, f]).toString().trim());
}
await b.close();
