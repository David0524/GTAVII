/**
 * The P0 "UI felt AI" board, filmed in the real game on WebGL2, locally (oversight 2026-12-09): free-roam HUD; combat
 * with the weapon readout, then the wheel; heat rising with a dispatch caption; an outcome card; pause → Pocketbook.
 * Each state is reached through the game's own systems where they exist (giveItem/equip, crime → witnesses → police),
 * and through the HUD's own entry points where a beat would take minutes to reach (the outcome card, a dispatch line).
 *   npx tsx tools/ui/p0Real.ts --port 5237 --out shots/p0   [--only hd|phone]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { withServer } from './shots';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.join(ROOT, arg('--out', 'shots/p0')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = arg('--only', '');
const SIZES = ([['hd', { width: 1920, height: 1080 }, false], ['phone', { width: 844, height: 390 }, true]] as const).filter(([n]) => !ONLY || n === ONLY);
const ev = (p: Page, js: string) => p.evaluate(`(async () => { ${js} })()`).catch((e) => `ERR ${String(e).slice(0, 160)}`);

await withServer(async (base) => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, vp, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    await ctx.addInitScript('Object.defineProperty(navigator, "gpu", { get: () => undefined })');
    const page = await ctx.newPage(); const log: string[] = [];
    // every console line except the GL driver's chatter goes to <size>.console.log (what a guarded throw says, and when)
    const con: string[] = []; const c0 = Date.now(); const ts = () => `+${((Date.now() - c0) / 1000).toFixed(1)}s`;
    page.on('console', (m) => { const t = m.text(); if (/GL Driver Message/.test(t)) return; con.push(`${ts()} ${m.type()} ${t.slice(0, 400)}`); if (m.type() === 'error') console.log('  [page]', t.slice(0, 200)); });
    page.on('crash', () => { con.push(`${ts()} PAGE CRASHED`); console.log('  [crash] the page crashed (renderer process gone)'); fs.writeFileSync(path.join(OUT, `${name}.console.log`), con.join('\n') + '\n'); });
    page.on('pageerror', (e) => { con.push(`${ts()} pageerror ${String(e).slice(0, 400)}`); console.log('  [pageerror]', String(e).slice(0, 200)); });
    const shot = async (n: string, note: unknown) => { con.push(`--- ${n}`); await page.screenshot({ path: path.join(OUT, `${name}_${n}.png`) }); log.push(`${n}: ${JSON.stringify(note)}`); console.log(name, n, JSON.stringify(note)); };
    // start the way a player does: the title, New game, M1's opening (skipped to its last frame), so M1 is open and the
    // Pocketbook has its first lines
const cam = async (tag: string) => { const r = await ev(page, `const T = window.__T74, c = T.camera.position, H = T.ui.cinema.host, p = H.player(); const cv = T.renderer.domElement; return { mode: T.mode, cam: [c.x, c.y, c.z].map((v) => +v.toFixed(2)), player: [p.x, p.z].map((v) => +v.toFixed(2)), aim: !!H.aim?.()?.aiming, canvas: cv.width + 'x' + cv.height + ' ' + getComputedStyle(cv).visibility + ' ' + getComputedStyle(cv).opacity };`); log.push(`${tag} ${JSON.stringify(r)}`); console.log(name, tag, JSON.stringify(r)); };
    await page.goto(`${base}/?quality=low`);
    await page.waitForFunction(() => { const m = document.querySelector('.t74-menu') as HTMLElement | null; return !!m && m.style.visibility !== 'hidden' && !!m.querySelector('button, .t74-row'); }, null, { timeout: 900_000, polling: 2000 });
    await page.waitForTimeout(1000);
    await ev(page, `[...document.querySelectorAll('.t74-menu button, .t74-menu .t74-row')].find((e) => /new game/i.test(e.textContent ?? ''))?.click();`);
    await page.waitForFunction(() => !!(window as any).__T74?.ui?.cinema?.playing || (window as any).__T74?.ui?.state === 'play', null, { timeout: 180_000, polling: 500 });
    await ev(page, `const c = window.__T74.ui.cinema; if (c.playing && c.tl) c.seek(c.tl.duration - 0.3);`);
    await page.waitForFunction(() => (window as any).__T74?.gameplay?.g && (window as any).__T74.ui?.state === 'play' && !(window as any).__T74.ui.cinema.playing, null, { timeout: 180_000, polling: 1000 });
    await page.waitForTimeout(8000);
    // 1. free roam: whatever the HUD shows on its own after a few seconds of walking about
    await shot('1_roam', await ev(page, `const T = window.__T74; return { state: T.ui.state, backend: T.backend };`));
    // 2. combat: a handgun from the build's catalogue, equipped and aimed; the readout shows
    const armed = await ev(page, `const T = window.__T74, g = T.gameplay.g, H = T.ui.cinema.host, lead = H.player().lead;
      for (const id of ['item.revolver_service', 'item.snub', 'item.pump', 'item.knife']) { try { g.giveItem(lead, id, 1); } catch {} }
      for (const it of H.inventory().items.filter((i) => i.kind === 'weapon')) { const d = g.reg.items.get(it.id), wid = d?.weapon; if (!wid) continue; const w = g.reg.weapon(wid);
        if (w.ammo) { g.giveItem(lead, w.ammo, 24); g.inv.ensure(lead).loaded.set(wid, w.magazine ?? 6); } }
      const guns = H.inventory().items.filter((i) => i.kind === 'weapon');
      const gun = guns.find((w) => /revolver|snub|pistol/.test(w.id)) ?? guns[0];
      const ok = gun ? (g.equip(gun.id) || g.equip(gun.id.replace(/^item\./, 'weapon.'))) : false;
      return { guns: guns.map((w) => w.id), equipped: ok };`);
    await page.waitForTimeout(2500);
    await shot('2_armed', armed); await cam('cam armed');
    await ev(page, `window.__T74.ui.show('weapons');`); await page.waitForTimeout(2500);
    await shot('3_wheel', 'wheel open'); await cam('cam wheel');
    // close it the way that device would: a tap on the lit slot on a phone (a key press would switch the game to keyboard), Esc on a desktop
    if (touch) await ev(page, `document.querySelector('.u-weapons .ws-slot.is-focus, .u-weapons .ws-slot.eq')?.click();`); else await page.keyboard.press('Escape').catch(() => {});
    await ev(page, `const T = window.__T74; T.ui.hub?.hide?.(); document.querySelector('.u-weapons')?.dispatchEvent(new Event('close'));`); await page.waitForTimeout(1500);
    log.push('after wheel ' + await page.evaluate(() => JSON.stringify({ body: document.body.className, modal: [...document.querySelectorAll('.u-weapons, .t74-modal, [class*="u-"]')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > innerWidth * .9 && e.getBoundingClientRect().height > innerHeight * .9).map((e) => e.className.slice(0, 60)), canvasFilter: (document.querySelector('canvas') as HTMLCanvasElement | null)?.style.filter ?? '', backdrop: (document.querySelector('#backdrop') as HTMLElement | null)?.style.cssText.slice(0, 80) ?? '' })));
    console.log(name, 'after wheel', log[log.length - 1]);
    // 3. heat: a shot fired in the open, through gameplay's own crime → witnesses → police; then a dispatch line
    // a witness got to a call box: gameplay's own report path (file → radio → units planned), so the heat is the game's
    const heat = await ev(page, `const T = window.__T74, g = T.gameplay.g, P = g.policeSys, me = g.player, at = me ? (g.actors.get(me.id)?.pos() ?? [0, 0, 0]) : [0, 0, 0];
      const r = P.file({ witness: 'p0.witness', perp: me.id, kinds: ['shooting'], desc: { sex: { v: 'man', c: 0.8 }, clothes: [{ v: 'tan suit', c: 0.6 }], armed: { v: true, c: 0.9 } }, lastKnown: [at[0], at[2]], crimeAt: [at[0], at[2]], via: 'callbox', time: 0 });
      return { report: r?.id ?? null, heatLevel: r?.heat ?? null };`);
    await page.waitForTimeout(9000);
    const h = await ev(page, `const H = window.__T74.ui.cinema.host; const x = H.heat(); return { phase: x.phase, units: x.units?.length ?? 0 };`);
    await ev(page, `window.__T74.ui.hud.subtitle('Central', 'Shots fired, Broadway and Twenty-third. Units responding, see the man.', 'ambient', 30);`);
    await page.waitForTimeout(1200);
    await cam('cam heat'); await shot('4_heat', { heat, h });
    // 4. outcome card after a beat (the HUD's own entry point; the payload a mission end sends)
    await ev(page, `window.__T74.ui.hud.mcard.show({ result: 'passed', title: 'Walk with Mayhew', cash: 40, lines: [{ label: 'Paid', value: '$40' }, { label: 'Mayhew', value: 'Owes you one' }] });`);
    await page.waitForFunction(() => { const c = document.querySelector('.u-mcard .cash'); return !c || c.textContent === '$40.00'; }, null, { timeout: 30_000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(300);
    await shot('5_outcome', 'missionEnd passed');
    await page.waitForTimeout(6000);
    // 5. pause → Pocketbook
    await ev(page, `window.__T74.ui.show('pockets');`); await page.waitForTimeout(1500);
    await ev(page, `[...document.querySelectorAll('.t74-subtabs button')].find((b) => /pocketbook/i.test(b.textContent ?? ''))?.click();`); await page.waitForTimeout(1500);
    const pbd = await ev(page, `const w = document.querySelector('.pb-wrap'), b = document.querySelector('.pb'); const r = b?.getBoundingClientRect();
      const anc = []; let e = w; while (e && e !== document.body) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) anc.push(e.className.slice(0, 40) + ':' + cs.display + '/' + cs.visibility + '/' + cs.opacity); e = e.parentElement; }
      const tabs = [...document.querySelectorAll('.t74-subtabs button')].map((x) => x.textContent.trim() + (x.classList.contains('on') ? '*' : ''));
      return { body: document.body.className, mcard: document.querySelector('.u-mcard')?.className ?? '-', wrap: !!w, len: w?.innerHTML.length ?? 0, rect: r ? [r.x, r.y, r.width, r.height].map((v) => v | 0) : null, hidden: anc, tabs, inHub: !!w?.closest('.u-hubbody'), bodyKids: document.querySelector('.u-hubbody')?.children.length ?? -1 };`);
    await shot('6_pocketbook', pbd);
    await page.waitForTimeout(2500); await shot('6b_pocketbook_later', 'same, 2.5 s later');
    fs.writeFileSync(path.join(OUT, `${name}.log`), log.join('\n') + '\n');
    fs.writeFileSync(path.join(OUT, `${name}.console.log`), con.join('\n') + '\n');
    await ctx.close();
  }
  await browser.close();
});
process.exit(0);
