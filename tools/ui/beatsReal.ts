/**
 * The moments around a mission in the real game on WebGL2, locally (board 15), at 1080p and iPhone landscape:
 * the first-launch loading and title, New game into the M1 handoff (the objective line), a failed mission with its
 * reason, the start of the mission again (its title card), a passed mission, a death inside a mission (the reel change,
 * the hospital card, what was lost), and an arrest (custody, then the precinct steps).
 *   npx tsx tools/ui/beatsReal.ts --port 5242 --out shots/beats --tag before   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/beats')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'before'), ONLY = arg('--only', '');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, wait = 1800, note: unknown = '') => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    await page.goto(`${base}/?quality=low`);
    await shot('0_loading', 2500);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await shot('1_title', 2500);
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 180_000, polling: 500 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await shot('2_handoff', 300, await ev(page, `const M = window.__T74.missions; return { active: M?.active?.def?.id ?? null };`));
    await shot('3_objective', 4000);
    // money, a gun and loose ammo in the pockets so the hospital and the property clerk have something to take
    const ARM = `const T = window.__T74, g = T.gameplay.g, H = T.ui.cinema.host, lead = H.player().lead;
      for (const id of ['item.revolver_service', 'item.knife']) { try { g.giveItem(lead, id, 1); } catch {} }
      for (const it of H.inventory().items.filter((i) => i.kind === 'weapon')) { const d = g.reg.items.get(it.id), wid = d?.weapon; if (!wid) continue; const w = g.reg.weapon(wid);
        if (w.ammo) { g.giveItem(lead, w.ammo, 24); g.inv.ensure(lead).loaded.set(wid, w.magazine ?? 6); } }
      const gun = H.inventory().items.find((i) => i.kind === 'weapon' && /revolver/.test(i.id)); if (gun) g.equip(gun.id) || g.equip(gun.id.replace(/^item\./, 'weapon.'));
      return { money: g.inv.ensure(lead).money, items: H.inventory().items.map((i) => i.id + 'x' + (i.qty ?? 1)) };`;
    await ev(page, `window.__T74.gameplay.g.inv.ensure(window.__T74.ui.cinema.host.player().lead).money += 18500;`);
    log.push('armed ' + JSON.stringify(await ev(page, ARM)));
    // a mission failed with its reason, then the same mission started again (its title card)
    const mid = await ev(page, `const M = window.__T74.missions; const id = M.active?.def?.id; if (!id) return null; M.fail('Spotted'); return id;`);
    await shot('4_failed', 1400, mid);
    // Carry on, then the job started afresh from its giver: its title card, then the first objective under it
    await ev(page, `(document.querySelector('.u-mcard .mc-go') ?? document.querySelector('.u-mcard'))?.click();`);
    await page.waitForTimeout(2500);
    await ev(page, `const M = window.__T74.missions; const m = M.missions.get(${JSON.stringify(mid)}); if (m && !M.active) M.begin(m);`);
    await shot('5_start', 1200);
    await shot('5b_start_obj', 4200);
    // passed
    await ev(page, `window.__T74.missions.finish(true);`);
    await shot('6_passed', 2200);
    await page.waitForTimeout(6000);
    // death inside the mission: the reel change, then the hospital card
    await ev(page, `const M = window.__T74.missions; const m = M.missions.get(${JSON.stringify(mid)}); if (m && !M.active) M.begin(m);`);
    await page.waitForTimeout(3000);
    await ev(page, `const g = window.__T74.gameplay.g, p = window.__T74.player.pos; g.outcomes.wasted(window.__T74.ui.cinema.host.player().lead, [p.x, p.z]); return 1;`);
    await shot('7_death_fade', 600);
    await shot('7b_hospital', 2400);
    await ev(page, `document.querySelector('.rl-go')?.click();`);
    await page.waitForTimeout(3000);
    // arrest: custody, then the precinct steps after a night in the tank
    log.push('rearmed ' + JSON.stringify(await ev(page, ARM)));
    log.push('arrest ' + JSON.stringify(await ev(page, `const g = window.__T74.gameplay.g; g.outcomes.arrested(window.__T74.ui.cinema.host.player().lead, 'pct.gramercy', 2, ['shooting']); return 1;`)));
    await shot('8_custody', 1800);
    await ev(page, `window.__T74.gameplay.g.outcomes.release('night');`);
    await shot('9_released', 2200);
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
