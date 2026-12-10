/**
 * The period HUD in the real game (oversight: one board, 1080p and iPhone): the minimap and the place card over the street,
 * the gun readout armed, the radial wheel with its silhouettes, the police in pursuit and searching with a dispatch caption,
 * a failed job (Retry / Carry on), a passed job, the hospital card and custody. Everything through the game's own paths
 * (gameplay inventory, police reports, the mission runtime, outcomes).
 *   npx tsx tools/ui/periodReal.ts --out shots/period --tag real   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/period')); fs.mkdirSync(OUT, { recursive: true });
const TAG = arg('--tag', 'real'), ONLY = arg('--only', ''), Q = arg('--q', ''), CARS = process.argv.includes('--cars'); // --cars: the lot and the Cars tab mid-play, then back to the street (carThumb, vehicles 4bbceff2) // --q 'post=0' etc: extra URL params (engine flags)
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
// page-side scripts are plain JS (no TypeScript casts inside these strings)
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined }); try { localStorage.setItem("t74.ghost", "true"); } catch {}');
    const page = await ctx.newPage(); const log: string[] = [];
    page.on('pageerror', (e) => log.push(`pageerror ${String(e).slice(0, 200)}`));
    const shot = async (n: string, wait = 1500, note: unknown = '') => { await ev(page, `window.__tag = 'before ${n}';`); await page.waitForTimeout(wait); try { await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${n}.png`), timeout: 90_000 }); } catch (e) { // a hung page (no frames) is a finding, not a crash
      const d = await page.evaluate(`(() => { const t = window.__T74; return { contextLost: t?.contextLost ?? null, frameGuard: t?.frameGuard ? [...t.frameGuard.errors] : 'n/a' }; })()`).catch(() => 'evaluate hung');
      log.push(`${n}: HUNG ${String(e).split('\n')[0]} diag ${JSON.stringify(d)}`); console.log(TAG, name, n, 'HUNG', JSON.stringify(d)); return; }
      log.push(`${n}: ${JSON.stringify(note)}`); console.log(TAG, name, n); };
    const closeCards = () => ev(page, `for (const b of document.querySelectorAll('.u-mcard .mc-go, .u-reel .rl-go')) { if (b.getBoundingClientRect().width) b.click(); }`);
    const diag = async (n: string) => { const d = await ev(page, `const t = window.__T74; const c = document.querySelector('#app canvas'); const gl = c && (c.getContext('webgl2') || c.getContext('webgl')); return { contextLost: t.contextLost ?? null, frameGuard: t.frameGuard ? [...t.frameGuard.errors] : 'n/a', canvas: c ? [c.width, c.height, c.clientWidth, c.clientHeight] : null, buffer: gl ? [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.isContextLost()] : null, cam: t.camera ? [t.camera.position.x, t.camera.position.y, t.camera.position.z].map((v) => Math.round(v)) : null, thumbs: (window.__thumbs || []).splice(0) };`); log.push(`${n} diag: ${JSON.stringify(d)}`); console.log(TAG, name, n, 'diag', JSON.stringify(d)); };
    await page.goto(`${base}/?quality=low&webgl=1${Q ? `&${Q}` : ''}`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    // every item-thumbnail render (engine's suspect for the black world: a stale thumbnail target), tagged with the frame
    // the rig was on when it ran; each dump lists and clears them
    await ev(page, `const h = window.__T74.host; window.__thumbs = []; window.__tag = 'boot'; const f = h && h.itemThumb; if (f) h.itemThumb = function (id, a) { window.__thumbs.push(window.__tag + ' ' + id + ' @' + Math.round(performance.now())); return f.apply(this, arguments); }; const cf = h && h.carThumb; if (cf) h.carThumb = function () { window.__thumbs.push(window.__tag + ' car ' + JSON.stringify(arguments[0]).slice(0, 40) + ' @' + Math.round(performance.now())); return cf.apply(this, arguments); }; return [!!f, !!cf];`);
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent || ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing, null, { timeout: 900_000, polling: 1000 }); // the cast card can hold for minutes at 1080p on SwiftShader
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(5000);
    await shot('1_street', 300);
    if (CARS) {
      // the car lot (always draws its stock with carThumb), back out; the Cars tab, back out; then the street again
      await ev(page, `window.__T74.ui.show('carlot');`); await shot('c1_lot', 4000); await diag('c1_lot');
      await page.keyboard.press('Escape'); await page.waitForTimeout(800); await closeCards();
      await ev(page, `window.__T74.ui.show('cars');`); await shot('c2_cars', 3000); await diag('c2_cars');
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
      // the build has no car lot and a new game owns no car, so no screen draws a car here: render the thumbnails the Cars
      // and Garage screens ask for, through the same host.carThumb (engine's shared thumbnail queue), mid-play
      log.push('carThumb ' + JSON.stringify(await ev(page, `const h = window.__T74.host; window.__tag = 'carThumb calls'; if (!h.carThumb) return 'no carThumb';
        const out = []; for (const id of ['bancroft', 'bancroft_cab', 'walkin']) for (const a of ['side', 'three-quarter']) { try { const b = await h.carThumb({ id }, a); out.push(id + ' ' + a + ' ' + (b && b.size)); } catch (e) { out.push(id + ' ' + a + ' ERR ' + String(e).slice(0, 80)); } } return out;`)));
      await shot('c3_street_after', 3000); await diag('c3_street_after');
      await shot('c4_street_later', 6000); await diag('c4_street_later');
    }
    // armed: a service revolver, a snub, a pump gun and a razor from the build's catalogue, the revolver in hand
    log.push('arm ' + JSON.stringify(await ev(page, `const T = window.__T74, g = T.gameplay.g, H = T.ui.cinema.host, lead = H.player().lead;
      for (const id of ['item.revolver_service', 'item.snub', 'item.pump', 'item.straight_razor', 'item.knife']) { try { g.giveItem(lead, id, 1); } catch (e) {} }
      for (const it of H.inventory().items.filter((i) => i.kind === 'weapon')) { const d = g.reg.items.get(it.id), wid = d && d.weapon; if (!wid) continue; const w = g.reg.weapon(wid); if (w.ammo) { g.giveItem(lead, w.ammo, 24); g.inv.ensure(lead).loaded.set(wid, w.magazine || 6); } }
      const gun = H.inventory().items.find((i) => i.kind === 'weapon' && /revolver_service/.test(i.id)); if (gun) g.equip(gun.id) || g.equip(gun.id.replace(/^item\\./, 'weapon.'));
      window.__T74.ui.hud.ping('weapon', 30);
      return H.inventory().items.filter((i) => i.kind === 'weapon').map((i) => i.name);`)));
    await shot('2_readout', 2500);
    await ev(page, `window.__T74.ui.show('weapons');`); await shot('3_wheel', 2000);
    if (touch) await ev(page, `document.querySelector('.u-weapons .ws-slot.eq, .u-weapons .ws-slot')?.click();`); else await page.keyboard.press('Escape').catch(() => {});
    await ev(page, `window.__T74.ui.hub && window.__T74.ui.hub.hide && window.__T74.ui.hub.hide();`); await page.waitForTimeout(1500);
    // the police: a report through gameplay's own path, then a dispatch caption on the radio
    log.push('heat ' + JSON.stringify(await ev(page, `const g = window.__T74.gameplay.g, P = g.policeSys, me = g.player, a = me && g.actors.get(me.id), at = (a && a.pos()) || [0, 0, 0];
      const r = P.file({ witness: 'period.witness', perp: me.id, kinds: ['shooting'], desc: { sex: { v: 'man', c: 0.8 }, clothes: [{ v: 'white shirt', c: 0.6 }], armed: { v: true, c: 0.9 } }, lastKnown: [at[0], at[2]], crimeAt: [at[0], at[2]], via: 'callbox', time: 0 });
      return r ? r.id : null;`)));
    await page.waitForTimeout(9000);
    await ev(page, `window.__T74.ui.hud.subtitle('Car 14', 'Car one-four to Central, we\\'ll swing by Broadway. Ten-four.', 'ambient', 20);`);
    await shot('4_police', 1200, await ev(page, `return window.__T74.host.heat().phase;`)); await diag('4_police');
    await page.waitForTimeout(20000);
    await ev(page, `window.__T74.ui.hud.subtitle('Central', 'All cars, hold the corners around Madison Square.', 'ambient', 20);`);
    await shot('5_searching', 1200, await ev(page, `return window.__T74.host.heat().phase;`));
    // the bare canvas: everything but #app hidden (oversight 9.3: is the black from post or the scene?)
    await diag('5_searching');
    await ev(page, `const st = document.createElement('style'); st.id = 'nohud'; st.textContent = 'body > *:not(#app) { visibility: hidden !important }'; document.head.appendChild(st);`);
    await shot('5b_canvas', 600); await ev(page, `document.getElementById('nohud')?.remove();`);
    // the job's ends: failed (Retry / Carry on) and passed, through the mission runtime
    await ev(page, `const g = window.__T74.gameplay.g, lead = window.__T74.ui.cinema.host.player().lead; try { g.policeSys.clear && g.policeSys.clear(g.player.id); } catch (e) {}`);
    const mid = await ev(page, `const M = window.__T74.missions; let id = M.active && M.active.def.id; if (!id) { const m = M.missions.get('mission.dusk_on_broadway'); if (m) { M.begin(m); id = m.id; } } return id;`);
    await page.waitForTimeout(2500);
    await ev(page, `window.__T74.missions.fail('Spotted');`); await shot('6_failed', 1500, mid); await diag('6_failed');
    await closeCards(); await page.waitForTimeout(2500);
    await ev(page, `const M = window.__T74.missions, m = M.missions.get(${JSON.stringify(mid)}); if (m && !M.active) M.begin(m);`); await page.waitForTimeout(6000);
    await ev(page, `window.__T74.missions.finish(true);`); await shot('7_passed', 2200); await diag('7_passed');
    await page.waitForTimeout(6500);
    // the hospital (inside the job, so Retry) and custody, through gameplay's outcomes
    await ev(page, `const M = window.__T74.missions, m = M.missions.get(${JSON.stringify(mid)}); if (m && !M.active) M.begin(m);`); await page.waitForTimeout(3000);
    await ev(page, `const g = window.__T74.gameplay.g, p = window.__T74.player.pos; g.outcomes.wasted(window.__T74.ui.cinema.host.player().lead, [p.x, p.z]);`);
    await shot('8_hospital', 2600);
    await closeCards(); await page.waitForTimeout(2500);
    await ev(page, `const g = window.__T74.gameplay.g; g.outcomes.arrested(window.__T74.ui.cinema.host.player().lead, 'pct.gramercy', 2, ['shooting']);`);
    await shot('9_custody', 2000);
    fs.writeFileSync(path.join(OUT, `${TAG}_${name}.log`), log.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
