/** Lab frames of the day's paper, the help card and the Help page.   npx tsx tools/ui/paperLab.ts --port 5245 --out DIR */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; }, OUT = arg('--out', 'shots/paper'); fs.mkdirSync(OUT, { recursive: true });
await withServer(async (base) => {
  const b = await chromium.launch();
  for (const [size, vp, touch] of [['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const) for (const [n, q] of [['paper', 'screen=paper&paper=1974-06-25'], ['card', 'screen=hud&teach=heavy'], ['help', 'screen=help&met=1']] as const) {
    const p = await (await b.newContext({ viewport: vp, hasTouch: touch, isMobile: touch })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
    if (n === 'help') await p.addInitScript(() => localStorage.setItem('t74.lessons', JSON.stringify({ sprint: { n: 1, at: 0 }, talk: { n: 1, at: 0 }, heavy: { n: 1, at: 0 }, wound: { n: 1, at: 0 }, cover: { n: 0, at: 0, done: true }, reload: { n: 2, at: 0 } })));
    await p.goto(`${base}/uilab.html?${q}${touch ? '&touch=1' : ''}`); await p.waitForTimeout(3500); await p.screenshot({ path: path.join(OUT, `${n}_${size}.png`) }); await p.context().close();
  }
  await b.close();
}); process.exit(0);
