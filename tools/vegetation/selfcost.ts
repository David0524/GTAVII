/** Main-thread time of the park's own per-frame functions, called 600 times each in the running game: npx tsx tools/vegetation/selfcost.ts <port> */
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.goto(`http://localhost:${process.argv[2]}/?webgl=1&seed=1974&fresh=1&title=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&quality=high&look=hdr&weather=clear&time=18:00&timescale=0&cam=88,1.6,-160,176.2,1.3`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 });
await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return f && f.complete; })()`, null, { polling: 1000 }); await p.waitForTimeout(60_000);
console.log(await p.evaluate(`(() => { const T = window.__T74, S = T.sim, P = window.__parkLife, c = T.camera.position; let f = null; T.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; });
  const M = window.__vegMeters, t = (n, g) => { for (let i = 0; i < 60; i++) g(); const a = performance.now(); for (let i = 0; i < 600; i++) g(); return n + ' ' + ((performance.now() - a) / 600).toFixed(3) + ' ms'; };
  const L = P.with(S.wildlife), out = [L.length + ' animals, ' + P.squirrels.length + ' squirrels, ' + P.sparrows.length + ' sparrows, ' + S.peds.length + ' people'];
  out.push(t('parkLife.update', () => P.update(0.016, c, S.peds, 18, 0)), t('pigeons.sync', () => M.pigeons.sync(L, 0.016, c)), t('beasts.sync', () => M.beasts.sync(L, 0.016, c, S.peds)), t('field.update', () => f.update(0.0001, c, T.camera)), t('lawns lay', () => { f.lawns.update(c, f.view, true); }), t('near lay', () => { f.near.update(c, f.view, true); }), t('fallen lay', () => { f.fallen.update(c, f.view, true); }));
  return out.join('\\n'); })()`)); await b.close();
