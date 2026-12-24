/**
 * Prompt audit in the real game (oversight P1, gameplay fh23: "Take cover" offered with no prompt during M1.1's escort).
 * New game → the escort; the lead stood next to the nearest cover point; then gameplay's answer (nearestInteractable,
 * contextAction, the touch context) against what's on screen (.u-ctx, the touch context button). 1080p and iPhone.
 *   npx tsx tools/ui/coverReal.ts --out shots/cover [--only hd|phone] [--tag before]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/cover')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = arg('--only', ''), TAG = arg('--tag', 'cover');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 200)}`);

// what gameplay offers vs what the player can see
const STATE = `const T = window.__T74, g = T.gameplay.g, h = T.host;
  const ni = g.nearestInteractable && g.nearestInteractable(), ca = g.contextAction && g.contextAction(), tc = h.touch && h.touch.context ? h.touch.context() : null;
  const ctx = document.querySelector('.u-hud .u-ctx'), cs = ctx ? getComputedStyle(ctx) : null, r = ctx ? ctx.getBoundingClientRect() : null;
  const tb = document.querySelector('.tc-id-ctx'), tbs = tb ? getComputedStyle(tb) : null;
  return { offered: ni ? { verb: ni.verb, label: ni.label, worldPos: !!ni.worldPos } : null, contextAction: ca ? ca.kind : null, touchContext: tc ? tc.label : null,
    prompt: ctx ? { cls: ctx.className, display: cs.display, opacity: cs.opacity, text: ctx.textContent.trim().slice(0, 60), w: Math.round(r.width), h: Math.round(r.height) } : 'no .u-ctx',
    touchButton: tb ? { text: tb.textContent.trim().slice(0, 40), cls: tb.className, display: tbs.display, vis: tbs.visibility } : null, mode: h.touch && h.touch.mode ? h.touch.mode() : null, ui: T.ui.state };`;

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, note: unknown) => { await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); const s = `${n}: ${JSON.stringify(note)}`; log.push(s); console.log(name, s.slice(0, 700)); };
    await page.goto(`${base}/?quality=low&webgl=1`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 900_000, polling: 1000 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(5000);
    await shot('0_escort', await ev(page, STATE));
    // the nearest cover point, the lead stood 1 m off it
    const moved = await ev(page, `const T = window.__T74, g = T.gameplay.g, P = T.player; const me = P.pos; let best = null, bd = 1e9;
      for (const c of g.cover.points) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; best = c; } }
      if (!best) return 'no cover points'; const nx = best.nx ?? best.normal?.[0] ?? 0, nz = best.nz ?? best.normal?.[1] ?? 1;
      P.teleport(best.x + nx * 1.0, me.y, best.z + nz * 1.0, P.heading); return { at: [best.x, best.z], was: Math.round(bd), keys: Object.keys(best).slice(0, 12) };`);
    log.push('moved ' + JSON.stringify(moved));
    await page.waitForTimeout(2500);
    await shot('1_at_cover', await ev(page, STATE));
    await page.waitForTimeout(1500);
    await shot('2_at_cover_later', await ev(page, STATE));
    // a vehicle's side (the bus in fh23): the nearest car cover, the lead beside it, then the offer against the screen
    // every 100 ms for 3 s, so a flicker or a lag between gameplay's answer and the prompt shows up
    const vmoved = await ev(page, `const T = window.__T74, g = T.gameplay.g, P = T.player; const me = P.pos; let best = null, bd = 1e9;
      for (const c of g.cover.points) { const o = g.cover.objects && g.cover.objects.get(c.obj); if (!o || !o.vehicle) continue; const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; best = c; } }
      if (!best) return 'no vehicle cover'; P.teleport(best.x + best.nx * 0.8, me.y, best.z + best.nz * 0.8, P.heading); return { car: best.obj, was: Math.round(bd) };`);
    log.push('vehicle ' + JSON.stringify(vmoved)); console.log(name, 'vehicle', JSON.stringify(vmoved));
    const samples: string[] = [];
    for (let k = 0; k < 30; k++) {
      const s = await ev(page, `const g = window.__T74.gameplay.g, ca = g.contextAction(), ctx = document.querySelector('.u-hud .u-ctx'), cs = getComputedStyle(ctx), tb = document.querySelector('.tc-id-ctx');
        return (ca ? ca.kind : '-') + '/' + (ctx.classList.contains('on') ? 'on' : 'off') + '@' + (+cs.opacity).toFixed(2) + (tb ? '/btn:' + tb.textContent.trim() : '');`);
      samples.push(String(s)); await page.waitForTimeout(100);
    }
    log.push('vehicle samples ' + samples.join(' ')); console.log(name, 'vehicle samples', samples.join(' '));
    await shot('3_vehicle', await ev(page, STATE));
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
