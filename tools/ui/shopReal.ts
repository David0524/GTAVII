/**
 * The shop and purchase flow in the real game on WebGL2, locally (board 16), at 1080p and iPhone landscape: a street
 * cart (walk up, the context button, its menu, buy), a shop's door (the prompt, the press), the counters (gun shop with
 * the permit strip, a diner, the drugstore, the clothing outlet), short of cash, a purchase (the register tape, the
 * cash change) and the thing in the pockets. M1 is failed and the lead moved off so no job holds the door prompts.
 *   npx tsx tools/ui/shopReal.ts --out shots/shop --tag before   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/shop')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'before'), ONLY = arg('--only', ''), DOOR_ONLY = process.argv.includes('--door');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    page.on('console', (m) => { if (/shops without a door/.test(m.text())) log.push(`console ${m.text()}`); });
    const shot = async (n: string, wait = 1800, note: unknown = '') => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    // the context press the device would make: E on a keyboard, a tap on the touch context button
    const press = async () => {
      // wait for the prompt the player would wait for (the 5 Hz prompt scan at a software renderer's frame rate)
      await page.waitForFunction(() => !!(window as any).__T74?.host?.interactable?.(), null, { timeout: 10_000, polling: 250 }).catch(() => undefined);
      if (touch) await page.locator('.tc-id-ctx').waitFor({ state: 'visible', timeout: 6000 }).catch(() => undefined);
      if (!touch) { await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE'); return 'key'; }
      const b = await page.locator('.tc-id-ctx').boundingBox().catch(() => null);
      if (!b) return 'no ctx button';
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); return 'tap';
    };
    const state = () => ev(page, `const T = window.__T74; return { prompts: T.host?.prompts?.().map((p) => p[1]), modal: (window.__T74.ui.modal ?? [...document.querySelectorAll('.u-screen')].find((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'))?.className ?? null, cash: T.host?.inventory?.().cash, spot: T.shops?.spot?.id ?? null, job: T.missions?.active?.def?.id ?? null };`);
    await page.goto(`${base}/?quality=low`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 180_000, polling: 500 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(5000);
    // off the job: fail M1 quietly (close its card) and walk the lead away from the giver
    // M1 restarts itself when its giver is near (reported to gameplay), and a job keeps the shop doors shut: for the
    // capture the opening job is marked done, as a player past M1 would have it
    await ev(page, `const M = window.__T74.missions; const id = M?.active?.def?.id; if (M?.active) M.fail('Left'); if (id) M.host?.state?.().missions && (M.host.state().missions[id] = 'done'); setTimeout(() => document.querySelector('.u-mcard .mc-go')?.click(), 1200);`);
    await page.waitForTimeout(1500);
    // leave whatever counter or screen is up, the way a player would (its Leave / close), then the street
    const leave = async () => { await ev(page, `for (const b of document.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.width && /^\\s*(Leave|Resume)\\s*$/i.test(b.textContent ?? '')) b.click(); }`); await page.waitForTimeout(600); };
    const go = (ref: string, dx = 0, dz = 0) => ev(page, `const T = window.__T74, p = T.missions.resolve(${JSON.stringify(ref)}); if (!p) return null; T.player.teleport(p.x + ${dx}, T.player.pos.y + 3, p.z + ${dz}); T.orbit?.snap?.(T.player.pos, T.player.heading); return [Math.round(p.x), Math.round(p.z)];`);
    const money = (dollars: number) => ev(page, `const g = window.__T74.gameplay.g, lead = window.__T74.ui.cinema.host.player().lead; g.inv.ensure(lead).money = ${Math.round(dollars * 100)};`);
    await money(64);
    if (!DOOR_ONLY) {
    // 1. a street cart: the nearest vendor the street has spawned
    const cart = await ev(page, `const T = window.__T74, g = T.gameplay.g; const [id, p] = [...g.vendorPos.entries()].find(([k]) => g.vendors.list.get(k)?.kind !== 'monte' && g.vendors.list.get(k)?.kind !== 'shoeshine') ?? []; if (!p) return null; T.player.teleport(p.x + 1.4, T.player.pos.y + 3, p.z + 0.6); T.orbit?.snap?.(T.player.pos, T.player.heading); return { id, kind: g.vendors.list.get(id).kind };`);
    await shot('1_cart_walkup', 3500, { cart, s: await state() });
    log.push('cart press ' + await press());
    await shot('2_cart_menu', 1500, await state());
    await ev(page, `document.querySelector('.u-vendor .vc-row')?.click();`);
    await shot('3_cart_bought', 600, await state());
    await page.waitForTimeout(2000); await leave();
    }
    // 2. the gun shop's door, the press, the counter (the opening job ended again here: it can start after the fail above)
    log.push('job ended ' + JSON.stringify(await ev(page, `const M = window.__T74.missions, id = M?.active?.def?.id ?? 'mission.dusk_on_broadway'; if (M?.active) M.fail('Left'); M.host.state().missions[id] = 'done'; M.lastFailed = null; M.resumeAt = null; return id;`)));
    await page.waitForTimeout(1500); await ev(page, `document.querySelector('.u-mcard .mc-go')?.click();`);
    log.push('gun door at ' + JSON.stringify(await go('W 38th St & 8th Ave', 9, 9)));
    await shot('4_gun_door', 3500, await state());
    log.push('gun press ' + await press());
    await shot('5_gun_counter', 2000, await state());
    if (!(await ev(page, `return !!document.querySelector('.u-shop:not([style*="display: none"])')`))) await ev(page, `window.__T74.ui.show('shop', { shop: 'shop.gun_shop_38' });`);
    await shot('5b_gun_counter', 1200);
    if (DOOR_ONLY) { fs.writeFileSync(path.join(OUT, `${TAG}_${name}_door.log`), log.join('\n') + '\n'); await ctx.close(); continue; }
    // 3. short of cash at the counter
    await leave(); await money(3.4);
    await ev(page, `window.__T74.ui.show('shop', { shop: 'shop.gun_shop_38' });`);
    await shot('6_short', 1500, await state());
    // 4. a diner, the drugstore (buy: the tape, the cash), the clothing outlet
    await leave(); await money(64);
    await ev(page, `window.__T74.ui.show('shop', { shop: 'shop.royal_cafeteria' });`); await shot('7_diner', 1500);
    await leave(); await ev(page, `window.__T74.ui.show('shop', { shop: 'shop.drugstore_34' });`); await shot('8_drugstore', 1500);
    await ev(page, `document.querySelector('.u-shop .sh-card:not(.short)')?.click();`);
    await shot('9_bought', 700, await state());
    await leave(); await shot('9b_tape', 200);
    await ev(page, `window.__T74.ui.show('shop', { shop: 'shop.eighth_ave_outlet' });`); await shot('10_clothes', 2500);
    await leave(); await ev(page, `window.__T74.ui.show('pockets');`); await shot('11_pockets', 2000);
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
