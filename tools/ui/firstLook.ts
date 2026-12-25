/** What a player sees first of a scene: played as the game plays it, a picture as the black lifts and one at its first own framing, how long
 *  it held and what the game said it went on without.   npx tsx tools/ui/firstLook.ts m06_payout_table m25_the_car --port 5281 --out DIR [--quality low] */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, ids = a.filter((q, i) => !q.startsWith('--') && !(a[i - 1] ?? '').startsWith('--')), OUT = path.resolve(arg('--out', 'shots/first')); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  for (const id of ids) {
    const time = JSON.parse(fs.readFileSync(`content/cutscenes/${id}.json`, 'utf8')).time, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(600_000);
    await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;'); p.on('console', (m) => { if (/cutscene/.test(m.text())) console.log(' ', m.text().slice(0, 400)); }); p.on('pageerror', (e) => console.log('  pageerror', e.message.slice(0, 200)));
    await p.goto(`${base}/?title=0&quality=${arg('--quality', 'medium')}&look=hdr${time ? `&time=${time}` : ''}`); await p.waitForFunction(() => { const T = (window as any).__T74; const C = T?.ui?.cinema; if (C?.playing) { C.stop(true); return false; } return C?.host?.actors && T.ui.state === 'play'; }, null, { polling: 500 }); await p.waitForTimeout(3000);
    await p.evaluate((s) => { (window as any).__t = performance.now(); void (window as any).__T74.ui.playCutscene(s); }, id);
    await p.waitForFunction((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.scene?.id === `cut.${s}`; }, id, { polling: 100 }); const t1 = await p.evaluate(() => performance.now() - (window as any).__t);
    await p.waitForFunction(() => !(window as any).__T74.ui.cinema.holding, null, { polling: 50 }); const t2 = await p.evaluate(() => performance.now() - (window as any).__t), at = () => p.evaluate(() => +(window as any).__T74.ui.cinema.t.toFixed(2));
    for (const [n, t] of [['a', 0.65], ['b', 1.6]] as const) { await p.waitForFunction((q) => { const c = (window as any).__T74.ui.cinema; if (c.t < q) return false; c.paused = true; return true; }, t, { polling: 20 }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${id}_${n}.png`) }); console.log(' ', n, 'at', await at(), 's'); await p.evaluate(() => { (window as any).__T74.ui.cinema.paused = false; }); }
    console.log(`${id}: cast and room ${(t1 / 1000).toFixed(1)} s, then held ${((t2 - t1) / 1000).toFixed(1)} s`); await b.close();
  }
});
process.exit(0);
