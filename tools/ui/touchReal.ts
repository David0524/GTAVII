/**
 * The phone touch controls in the real game on WebGL2, locally (oversight 2026-12-09, board 13): idle on foot; the stick
 * held mid-drag; the context button mid long-press (Mouth off); a walk-and-talk line; armed (combat layout); a cutscene.
 * The onboarding ghosts are marked done, as for a returning player. Writes <out>/<tag>_<beat>.png and <tag>.log.
 *   npx tsx tools/ui/touchReal.ts --port 5239 --out shots/touch --tag before
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/touch')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'before');
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
  const page = await ctx.newPage(); const log: string[] = [];
  page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
  const shot = async (n: string, note: unknown) => { await page.screenshot({ path: path.join(OUT, `${TAG}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, n, JSON.stringify(note)); };
  const ctrls = () => ev(page, `const r = document.querySelector('.tc'); const on = [...document.querySelectorAll('.tc-btn:not(.off)')].map((b) => b.dataset.id + ':' + getComputedStyle(b).opacity.slice(0, 4)); return { root: r ? r.className + ' op ' + getComputedStyle(r).opacity.slice(0, 4) : 'none', on };`);
  // New game, M1's opening skipped to its last frame (the walk with Mayhew is live)
  await page.goto(`${base}/?quality=low`);
  await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
  await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? ''))?.click();`);
  await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 180_000, polling: 500 });
  await page.waitForTimeout(4000);
  await shot('0_cutscene', await ctrls());
  await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
  await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
  await page.waitForTimeout(9000);
  await shot('1_idle', await ctrls());
  // the stick: a thumb down on the left and dragged up-right, held
  await page.mouse.move(150, 290); await page.mouse.down(); await page.mouse.move(175, 262, { steps: 4 }); await page.waitForTimeout(400);
  await shot('2_stick', { ...(await ctrls() as object), move: await ev(page, `const i = window.__T74.ui.cinema.host.input; return [i.touchMove.x, i.touchMove.y].map((v) => +v.toFixed(2));`) });
  await page.mouse.up(); await page.waitForTimeout(1500);
  // the context button mid long-press (if a person is in reach)
  const cb = await ev(page, `const b = document.querySelector('.tc-id-ctx:not(.off)'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: b.textContent.trim() };`) as { x: number; y: number; label: string } | null;
  if (cb && typeof cb === 'object') { await page.mouse.move(cb.x, cb.y); await page.mouse.down(); await page.waitForTimeout(220); await shot('3_longpress', { label: cb.label }); await page.mouse.up(); await page.waitForTimeout(800); }
  else await shot('3_longpress', 'no context button in reach');
  // a walk-and-talk line on screen (the M1 walk's own, or a scene line)
  await ev(page, `window.__T74.ui.hud.subtitle('Mayhew', 'Walk with me. Broadway, uptown, nice and slow. Like we are still on the clock.', 'scene', 8);`); await page.waitForTimeout(900);
  await shot('4_dialogue', await ctrls());
  // armed: the combat layout
  await ev(page, `const T = window.__T74, g = T.gameplay.g, H = T.ui.cinema.host, lead = H.player().lead; try { g.giveItem(lead, 'item.revolver_service', 1); const d = g.reg.items.get('item.revolver_service'); if (d?.weapon) { const w = g.reg.weapon(d.weapon); if (w.ammo) g.giveItem(lead, w.ammo, 24); g.inv.ensure(lead).loaded.set(d.weapon, w.magazine ?? 6); g.equip(d.weapon); } } catch (e) { return String(e); }`);
  await page.waitForTimeout(2500);
  await shot('5_armed', await ctrls());
  fs.writeFileSync(path.join(OUT, `${TAG}.log`), log.join('\n') + '\n');
  await browser.close();
});
process.exit(0);
