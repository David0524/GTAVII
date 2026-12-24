/**
 * The opening on a slow device (oversight 9.2 verify): New game → the cast card holding on black while engine's
 * castReady waits for the real lead → the M1 opening (never the stand-in capsule) → the first frame of play → a help
 * box ("Press Use to talk.") with the minimap and the place name still up. 1080p and iPhone landscape.
 *   npx tsx tools/ui/openReal.ts --out shots/open --tag v92   [--only hd|phone|720]
 * --double (oversight 9.2 date card): New game pressed again at 1 s and 3 s; __ng counts how often host.newGame ran (should be 1).
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/open')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'v92'), ONLY = arg('--only', '');
const DOUBLE = process.argv.includes('--double');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true], ['720', { width: 1280, height: 720 }, false]] as const).filter(([n]) => ONLY ? true : n !== '720').filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    page.on('console', (m) => { if (/castReady|cast failed/i.test(m.text())) log.push(`console ${m.text()}`); });
    const shot = async (n: string, note: unknown = '') => { await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); log.push(`${n} t=${((Date.now() - T0) / 1000).toFixed(1)}s: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    // what's on screen: the veil/card, the cinema, the lead's mesh (a capsule stand-in or the real body), the HUD bits
    const state = () => ev(page, `const T = window.__T74, v = document.querySelector('.t74-veil'), b = T && T.body && T.body.object;
      let cap = null; if (b) { cap = false; b.traverse((o) => { if (o.geometry && /Capsule/i.test(o.geometry.type || '')) cap = true; }); }
      const cr = T && T.host && T.host.castReady ? T.host.castReady() : null;
      return { veil: v ? v.className : null, cinema: !!(T && T.ui && T.ui.cinema && T.ui.cinema.playing), state: T && T.ui && T.ui.state, castReady: cr, capsule: cap,
        minimap: (document.querySelector('.u-hud .t74-minimap') || {}).className || null, loc: !!document.querySelector('.u-hud .u-loc.show'), help: !!document.querySelector('.t74-teach.on, .u-teach.on, .tc-teach.on'), ng: window.__ng,
        card: (() => { const c = document.querySelector('.t74-veil .vl-card'); if (!c) return null; const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(), vw: [innerWidth, innerHeight] };`);
    const T0 = Date.now();
    await page.goto(`${base}/?quality=low`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    if (DOUBLE) await ev(page, `const h = window.__T74.host, f = h.newGame; window.__ng = 0; h.newGame = function () { window.__ng++; return f.apply(this, arguments); };`);
    const press = () => ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click();`);
    await press();
    if (DOUBLE) { await page.waitForTimeout(1000); await press(); await page.keyboard.press('Enter'); await page.waitForTimeout(2000); await press(); await page.keyboard.press('Enter'); }
    // the hold: a frame each 4 s until the opening plays (or 3 min)
    for (let k = 0; k < 45; k++) {
      await page.waitForTimeout(4000);
      const s = await state() as { cinema?: boolean };
      if (k < 3 || k % 5 === 0 || s.cinema) await shot(`1_hold_${String(k).padStart(2, '0')}`, s);
      if (s.cinema) break;
    }
    await page.waitForTimeout(3000); await shot('2_opening', await state());
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 }).catch(() => undefined);
    await page.waitForTimeout(1500); await shot('3_play', await state());
    // a help box with nothing else calling for the map: the radar must stay
    await page.waitForTimeout(9000); await shot('4_before_help', await state());
    await ev(page, `window.__T74.uiEvents.emit('teach', { verb: 'talk' });`);
    await page.waitForTimeout(2500); await shot('5_help', await state());
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
