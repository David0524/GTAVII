#!/usr/bin/env node
/** SAVE SWEEP, part 2: each save goes in through the real menu (Profiles & saves, Slot 1, Import), then the page is reopened and
 *  Enter pressed on Continue, in a fresh browser profile. What the player then sees is compared with what was noted at the save.
 *    node tools/playtest/saveSweep.cjs <url> <outDir> [name filter]   → <outDir>/sweep.jsonl, <outDir>/sweep/*.jpg */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { look } = require('./saveHook.cjs');
const [URL_, OUT, FILTER = ''] = process.argv.slice(2), dir = path.join(OUT, 'saves'), shots = path.join(OUT, 'sweep'); fs.mkdirSync(shots, { recursive: true });
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)), url = URL_.replace(/\/?$/, '/') + '?webgl=1&quality=low&seed=1974';
const near = (a, b) => b && a.noteObjective === a.objective && a.noteAt < 1; // the notes and the save are of the same moment
/** what the save file itself says: the notes taken beside it can be a second late */
const inFile = (f) => { let d = JSON.parse(fs.readFileSync(f)); d = d.data ?? d; if (typeof d === 'string') d = JSON.parse(d); const m = d.sections.mission?.data, g = d.sections.gameplay?.data, lead = d.party.activeCharacter, v = g?.inventory?.[lead], at = d.party.characters[lead].at;
  return { mission: m?.id ?? null, objective: m?.objective ?? null, leg: m?.leg ?? 0, x: at.x, y: at.y, z: at.z, minutes: Math.round(d.world.minutes), date: d.world.date, hp: g?.health?.[lead]?.hp, money: v?.money ?? null, equipped: v?.equipped ?? null, wearing: v?.wearing ?? null, items: JSON.stringify(v?.items ?? null), guns: JSON.stringify(v?.guns ?? null) }; };
const compare = (a, b) => { const bad = []; if (!b) return ['no game'];
  for (const k of ['mission', 'objective', 'leg', 'date', 'money', 'equipped', 'items', 'guns', 'wearing', ...(near(a, b) ? ['room', 'companion'] : [])]) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) bad.push(`${k}: ${a[k]} → ${b[k]}`);
  const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 3) bad.push(`place off by ${d.toFixed(1)} m`); if (Math.abs(a.y - b.y) > 1) bad.push(`height ${a.y} → ${b.y}`);
  if (Math.abs(b.minutes - a.minutes) > 6) bad.push(`clock ${a.minutes} → ${b.minutes}`); if (Math.abs((a.hp ?? 0) - (b.hp ?? 0)) > 5) bad.push(`health ${a.hp} → ${b.hp}`);
  if ((a.fight || b.fight) && !b.foes) bad.push(b.fight ? 'a fight with nobody in it' : 'the fight is not running (it may start again near its place)'); if (near(a, b) && JSON.stringify(a.route) !== JSON.stringify(b.route)) bad.push(`marker ${a.route} → ${b.route}`); if (!!a.car !== !!b.car) bad.push(`car ${a.car} → ${b.car}`);
  if (b.companion && !(b.companionAt < 15)) bad.push(`companion ${b.companion} at ${b.companionAt} m`); if (!b.active) bad.push('no control'); return bad; };
const sameUrl = (p) => p.goto(url, { waitUntil: 'commit' }), says = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.body?.innerText ?? ''), re, { timeout: 240000, polling: 500 });
const press = async (p, t) => { const b = await p.getByText(t, { exact: true }).first().boundingBox({ timeout: 60000 }); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(1.2); };
(async () => {
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.NODRAW === '1' ? ['--disable-gl-drawing-for-tests'] : [])] }), view = { viewport: { width: 640, height: 360 } }, states = path.join(OUT, 'states'); fs.mkdirSync(states, { recursive: true });
  const names = fs.readdirSync(dir).filter((x) => x.endsWith('.t74save.json') && x.includes(FILTER)).sort().map((x) => x.replace('.t74save.json', ''));
  // one title page takes every save in by the menu's Import; its storage is copied after each, so each Continue needs one page load
  const todo = names.filter((n) => !fs.existsSync(path.join(states, n + '.json')));
  if (todo.length) { const c = await br.newContext(view), p = await c.newPage(); await sameUrl(p); await says(p, 'Profiles & saves'); await press(p, 'Profiles & saves'); await press(p, 'Slot 1');
    for (const n of todo) { if (!(await p.getByText('Import', { exact: true }).first().isVisible().catch(() => false))) await press(p, 'Slot 1');
      const [ch] = await Promise.all([p.waitForEvent('filechooser', { timeout: 60000 }), press(p, 'Import')]); await ch.setFiles(path.join(dir, n + '.t74save.json')); await sleep(3); await c.storageState({ path: path.join(states, n + '.json'), indexedDB: true }); console.log('imported', n); }
    await c.close(); }
  for (const name of names) { const t0 = Date.now(), errs = [], ctx = await br.newContext({ ...view, storageState: path.join(states, name + '.json') }), p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
    let row; try { const n = JSON.parse(fs.readFileSync(path.join(dir, name + '.look.json'))), sv = inFile(path.join(dir, name + '.t74save.json')), a = { ...n, ...sv, noteObjective: n.objective, noteAt: Math.hypot(n.x - sv.x, n.z - sv.z) }; await sameUrl(p); await says(p, 'Continue'); await p.keyboard.press('Enter', { delay: 600 });
      await p.waitForFunction(() => window.__T74?.screen === 'play' && window.__T74.player.active, null, { timeout: 180000, polling: 500 }); await sleep(5);
      const b = await p.evaluate(look); await p.screenshot({ path: path.join(shots, name + '.jpg'), type: 'jpeg', quality: 75, timeout: 60000 }); row = { name, bad: compare(a, b), a, b }; } catch (e) { row = { name, bad: ['FAILED ' + e.message.slice(0, 160)] }; }
    row.errs = errs; row.s = Math.round((Date.now() - t0) / 1000); fs.appendFileSync(path.join(OUT, 'sweep.jsonl'), JSON.stringify(row) + '\n'); console.log(`${row.bad.length ? 'BAD ' : 'ok  '} ${name} (${row.s} s) ${row.bad.join('; ')} ${errs[0] ?? ''}`); await ctx.close().catch(() => {}); }
  await br.close();
})();
