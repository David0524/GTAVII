/**
 * The 1974 phone in the real game on WebGL2, locally (board 17), at 1080p and iPhone landscape: the lead at a real
 * payphone (gameplay's booths), the "Phone 10¢" prompt, the press (keys / the touch context button), the dial, calling in
 * on the desk (two of Manny's slips delivered through gameplay's own slip box first), a call (answered or rung out),
 * wanted ("Not now."), and the note under the door (gameplay pickUpSlips). Plus the HUD over the street for the
 * period-graphic check (minimap, caption, place card). M1 is ended first so no job holds the lead.
 *   npx tsx tools/ui/phoneReal.ts --out shots/phone --tag real   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/phone')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'real'), ONLY = arg('--only', '');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
// page-side scripts are plain JS: no TypeScript casts inside these strings
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, wait = 1500, note: unknown = '') => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    const state = () => ev(page, `const T = window.__T74, P = T.host.phone; const v = P && P.view(); return { prompt: (T.host.interactable && T.host.interactable()) ? T.host.interactable().label : null, dial: !!document.querySelector('.u-booth.modal-open, .u-booth:not([style*="none"]) .bd-card'), slips: !!document.querySelector('.u-slips .sl-paper'), cash: T.host.inventory().cash, view: v ? { where: v.where, wanted: v.wanted, waiting: v.channel && v.channel.waiting, contacts: v.contacts.length } : null };`);
    const press = async () => {
      await page.waitForFunction(() => !!(window as any).__T74?.host?.interactable?.(), null, { timeout: 10_000, polling: 250 }).catch(() => undefined);
      if (!touch) { await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE'); return 'key'; }
      await page.locator('.tc-id-ctx').waitFor({ state: 'visible', timeout: 6000 }).catch(() => undefined);
      const b = await page.locator('.tc-id-ctx').boundingBox().catch(() => null); if (!b) return 'no ctx button';
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); return 'tap';
    };
    const tap = async (sel: string) => { const l = page.locator(`${sel} >> visible=true`).first(); if (!(await l.count())) { log.push(`no ${sel}`); return false; } try { if (touch) await l.tap({ timeout: 4000 }); else await l.click({ timeout: 4000 }); return true; } catch { log.push(`tap failed ${sel}`); return false; } };
    await page.goto(`${base}/?quality=low`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 180_000, polling: 500 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(4000);
    // 0. the HUD over the street as M1 hands over (minimap, the caption, the place card): the period-graphic check
    await shot('0_hud', 600);
    // off the job (M1 marked done, as a player past it), then two of Manny's slips through gameplay's own box
    log.push('job ' + JSON.stringify(await ev(page, `const M = window.__T74.missions, id = (M.active && M.active.def.id) || 'mission.dusk_on_broadway'; if (M.active) M.fail('Left'); M.host.state().missions[id] = 'done'; M.lastFailed = null; M.resumeAt = null; setTimeout(() => document.querySelector('.u-mcard .mc-go')?.click(), 1200); return id;`)));
    await page.waitForTimeout(2000);
    log.push('slips ' + JSON.stringify(await ev(page, `const g = window.__T74.gameplay.g, lead = window.__T74.ui.cinema.host.player().lead, d = g.clock.clock.day;
      g.slips.deliver({ lead, channel: 'desk', from: 'Your mother', text: 'Your mother called. 2:15. Says you know what about. — M.', day: d, minutes: 855 });
      g.slips.deliver({ lead, channel: 'desk', from: 'No name', text: "Man called, wouldn't leave name. Called again. Said 'the bench.' — M.", day: d, minutes: 1240 });
      g.slips.deliver({ lead, channel: 'underDoor', from: '', text: 'Burn this. Then come.', day: d, minutes: 1250 });
      g.inv.ensure(lead).money = 6400; return g.slips.waiting(lead).length;`)));
    // 1. a real booth: the nearest of gameplay's payphones, the lead a step from it
    const booth = await ev(page, `const T = window.__T74, g = T.gameplay.g, me = T.player.pos; const p = g.phones.nearest(me.x, me.z); if (!p) return null; T.player.teleport(p.x + 1.2, me.y + 3, p.z + 0.4); T.orbit && T.orbit.snap && T.orbit.snap(T.player.pos, T.player.heading); return { id: p.id, x: Math.round(p.x), z: Math.round(p.z), n: g.phones.phones.size };`);
    log.push('booth ' + JSON.stringify(booth));
    await shot('1_booth_prompt', 3500, await state());
    log.push('press ' + await press());
    await shot('2_dial', 1500, await state());
    // 3. call in on the desk: ringing, then Manny's slips
    await tap('.u-booth .bd-ch');
    await shot('3_ringing', 400, await state());
    await shot('4_slip_desk', 2600, await state());
    await tap('.u-slips .sl-next'); await shot('4b_slip_desk2', 900);
    await tap('.u-slips .sl-done'); await page.waitForTimeout(800);
    // 5. a call from the book (open the first contact, its first ready call): answered or rung out
    if (!(await page.locator('.u-booth .bd-card >> visible=true').count())) { await page.waitForTimeout(1200); log.push('reopen ' + await press()); await page.waitForTimeout(1800); }
    await tap('.u-booth .bd-row[data-k="c"]'); await shot('5_contact', 700, await state());
    await tap('.u-booth .bd-call:not(.no)'); await shot('6_call', 2600, await state());
    await tap('.u-booth .bd-hang'); await page.waitForTimeout(800);
    // 7. wanted: a report on the lead, the booth says "Not now."
    // gameplay's own report path (a witness at a call box files it), as the HUD boards do
    log.push('heat ' + JSON.stringify(await ev(page, `const g = window.__T74.gameplay.g, P = g.policeSys, me = g.player, at = me ? ((g.actors.get(me.id) && g.actors.get(me.id).pos()) || [0, 0, 0]) : [0, 0, 0];
      const r = P.file({ witness: 'b17.witness', perp: me.id, kinds: ['assault'], desc: { sex: { v: 'man', c: 0.8 }, clothes: [{ v: 'white shirt', c: 0.6 }], armed: { v: false, c: 0.9 } }, lastKnown: [at[0], at[2]], crimeAt: [at[0], at[2]], via: 'callbox', time: 0 });
      return r ? r.id : null;`)));
    await page.waitForTimeout(9000);
    log.push('heat phase ' + JSON.stringify(await ev(page, `return window.__T74.host.heat().phase;`)));
    log.push('press ' + await press());
    await shot('7_wanted', 1500, await state());
    await tap('.u-booth .bd-hang'); await page.waitForTimeout(500);
    // 8. the note under the door (gameplay pickUpSlips → the slip)
    await ev(page, `window.__T74.gameplay.g.pickUpSlips('underDoor');`);
    await shot('8_under_door', 1500, await state());
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
