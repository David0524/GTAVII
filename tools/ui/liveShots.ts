/** Single pictures out of a cutscene, in the running game: each shot is held until the city round it is loaded and drawn.
 *    npx tsx tools/ui/liveShots.ts m01_offer --shots s1@0.4,s6@5.5 [--pick dlg.m01_offer#c1:0] [--quality high] --port 5281 --out DIR
 *  --pick: the answer to a choice; without it a shot that comes after a choice is never reached. A shot of a branch not picked is named and left out. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, id = a[0], OUT = path.resolve(arg('--out', 'shots/live')); fs.mkdirSync(OUT, { recursive: true });
const time = (JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../content/cutscenes/${id}.json`), 'utf8')) as { time?: string }).time;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900_000);
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200))); await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;');
  await p.goto(`${base}/?title=0&autoq=0&quality=${arg('--quality', 'high')}&look=hdr${time ? `&time=${time}` : ''}`);
  await p.waitForFunction(() => { const T = (window as any).__T74; return T?.ui?.cinema?.host?.actors && (T.ui.cinema.playing || T.ui.state === 'play'); }, null, { polling: 1000 }); await p.waitForTimeout(5000);
  await p.evaluate((s) => { const u = (window as any).__T74.ui; if (u.cinema.playing) u.cinema.stop(true); void u.playCutscene(s); }, id);
  await p.waitForFunction((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.tl && c.cam && c.scene?.id === `cut.${s}` && !c.holding; }, id, { polling: 200 }); // (while it is held behind black the street is not drawn: every picture showed the first shot)
  await p.evaluate(() => { (window as any).__T74.ui.cinema.paused = true; });
  for (const q of arg('--pick', '').split(',').filter(Boolean)) { const i = q.lastIndexOf(':'); await p.evaluate(([r, k]) => (window as any).__T74.ui.cinema.pick(r, Number(k)), [q.slice(0, i), q.slice(i + 1)]); }
  console.log('ready', await p.evaluate(() => (window as any).__T74.ui.cinema.tl.shots.map((s: { id: string }) => s.id).join(' ')));
  for (const s of arg('--shots', '').split(',')) {
    const [shot, t] = s.split('@'), r = await p.evaluate(async ([shot, t]) => {
      const T = (window as any).__T74, C = T.ui.cinema, i = C.tl.shots.findIndex((q: { id: string }) => q.id === shot); if (i < 0) return null; const at = C.tl.shotStart[i] + Number(t), t0 = performance.now(); let ok = 0;
      while (ok < 5 && performance.now() - t0 < 60_000) { C.seek(at); await new Promise((q) => setTimeout(q, 400)); ok = T.world?.idle && (T.links?.pending?.() ?? 0) === 0 ? ok + 1 : 0; }
      C.seek(at); return `${ok >= 5 ? 'ok' : 'NOT IDLE'} ${Math.round((performance.now() - t0) / 1000)} s, lens ${C.cam.position.toArray().map((v: number) => v.toFixed(2)).join(',')}`; }, [shot, t ?? '1']);
    if (r) await p.screenshot({ path: path.join(OUT, `${shot}_${t ?? '1'}.png`), timeout: 240_000 }); console.log(s, r ?? 'no such shot in this branch');
  }
  await b.close();
}); process.exit(0);
