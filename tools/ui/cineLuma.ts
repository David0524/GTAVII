/**
 * Luma trace of a cutscene played in real time (no seeking, no teleport): the real game with ?play=<id> at the script's
 * own time, a small screenshot every second, the shot and cinema time logged with each. Answers "is the start black, and
 * why": the per-shot mean luma, the exposure the post pipeline reports, and whether the cast and the interior are in.
 *   npx tsx tools/ui/cineLuma.ts m01_offer [--quality low|high] [--seconds 40] [--interval 1000] [--tag idle]
 * --interval: ms between samples (250 catches the 0.6 s fade-in); the samples stop after --seconds of wall time.
 * Writes shots/cine/luma/<id>_<quality>/NNN.jpg and trace.json (mean luma per frame is computed afterwards, outside the letterbox).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const id = args.find((a, i) => !a.startsWith('--') && !['--quality', '--seconds', '--port', '--interval', '--tag'].includes(args[i - 1] ?? '')) ?? 'm01_offer';
const quality = args.includes('--quality') ? args[args.indexOf('--quality') + 1] : 'low';
const seconds = args.includes('--seconds') ? Number(args[args.indexOf('--seconds') + 1]) : 40;
const interval = args.includes('--interval') ? Number(args[args.indexOf('--interval') + 1]) : 1000;
const tag = args.includes('--tag') ? `_${args[args.indexOf('--tag') + 1]}` : '';
const OUT = path.join(ROOT, 'shots/cine/luma', `${id}_${quality}${tag}`); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const sceneTime = (() => { try { return (JSON.parse(fs.readFileSync(path.join(ROOT, 'content/cutscenes', id + '.json'), 'utf8')) as { time?: string }).time; } catch { return undefined; } })();

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  const url = `${base}/?title=0&quality=${quality}&play=${id}${sceneTime ? `&time=${sceneTime}` : ''}`;
  console.log(url);
  const warnings: string[] = []; page.on('console', (m) => { if (/warm-up hold/.test(m.text())) warnings.push(m.text()); });
  const t0 = Date.now();
  await page.goto(url);
  // wait until the cutscene is actually running (the ?play= path starts it once the UI is up)
  // from the moment the scene exists (its warm-up hold keeps t at 0 behind black until the world is drawn)
  await page.waitForFunction(() => { const c = (window as any).__T74?.ui?.cinema; return !!(c && c.tl && c.playing); }, null, { timeout: 600_000, polling: 250 });
  const startedAfter = (Date.now() - t0) / 1000;
  const trace: unknown[] = [];
  const until = Date.now() + seconds * 1000;
  for (let i = 0; Date.now() < until; i++) {
    const info = await page.evaluate(() => {
      const T = (window as any).__T74, c = T.ui.cinema; if (!c?.tl) return null;
      const pp = T.postfx as any;
      return {
        t: +c.t.toFixed(2), shot: c.tl.shots[c.tl.shotIndexAt(c.t)]?.id ?? null, playing: T.ui.state,
        warm: c.warmUntil > 0, fade: (document.querySelector('.cine-fade') as HTMLElement | null)?.style.opacity ?? null,
        // the signals a "drawn yet?" test can use: world streaming, pending shader links, draw calls, frames
        idle: T.world?.idle ?? null, links: T.links?.pending?.() ?? null, pendingHost: c.host.pendingLinks?.() ?? null, calls: T.renderer?.info?.render?.calls ?? null, frames: T.frames?.count ?? T.frames ?? null, ready: c.host.sceneReady?.() ?? null,
        exposure: pp?.exposure ?? pp?.state?.exposure ?? pp?.uniforms?.exposure?.value ?? null,
        cast: (c.host.actors?.list?.() ?? []).map((a: any) => `${a.id}:${a.meshes}`).join(' '),
        sub: (document.querySelector('.cine-sub') as HTMLElement | null)?.innerText?.slice(0, 40) ?? '',
      };
    });
    await page.screenshot({ path: path.join(OUT, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 70 });
    trace.push({ i, wall: +((Date.now() - t0) / 1000).toFixed(2), ...(info ?? {}) });
    if (!info) break;
    await page.waitForTimeout(interval);
  }
  fs.writeFileSync(path.join(OUT, 'trace.json'), JSON.stringify({ id, quality, sceneTime, startedAfter, warnings, trace }, null, 1));
  console.log('started after', startedAfter.toFixed(1), 's;', trace.length, 'samples');
  await browser.close();
});
process.exit(0);
