#!/usr/bin/env node
/** SAVE SWEEP, part 2: each save goes in through the real menu (Profiles & saves, Slot 1, Import), then the page is reopened and
 *  Enter pressed on Continue, in a fresh browser profile. What the player then sees is compared with what was noted at the save.
 *    node tools/playtest/saveSweep.cjs <url> <outDir> [name filter]   → <outDir>/sweep.jsonl, <outDir>/sweep/*.jpg */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { look } = require('./saveHook.cjs');
const [URL_, OUT, FILTER = ''] = process.argv.slice(2), dir = path.join(OUT, 'saves'), shots = path.join(OUT, 'sweep'); fs.mkdirSync(shots, { recursive: true });
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000)), url = URL_.replace(/\/?$/, '/') + '?webgl=1&quality=low&seed=1974';
const compare = (a, b) => { const bad = []; if (!b) return ['no game'];
  for (const k of ['mission', 'objective', 'leg', 'room', 'companion', 'date', 'money', 'equipped', 'items']) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) bad.push(`${k}: ${a[k]} → ${b[k]}`);
  const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 3) bad.push(`place off by ${d.toFixed(1)} m`); if (Math.abs(a.y - b.y) > 1) bad.push(`height ${a.y} → ${b.y}`);
  if (Math.abs(b.minutes - a.minutes) > 6) bad.push(`clock ${a.minutes} → ${b.minutes}`); if (Math.abs((a.hp ?? 0) - (b.hp ?? 0)) > 5) bad.push(`health ${a.hp} → ${b.hp}`);
  if (JSON.stringify(a.route) !== JSON.stringify(b.route)) bad.push(`marker ${a.route} → ${b.route}`); if (!!a.car !== !!b.car) bad.push(`car ${a.car} → ${b.car}`);
  if (b.companion && !(b.companionAt < 15)) bad.push(`companion ${b.companion} at ${b.companionAt} m`); if (!b.active) bad.push('no control'); return bad; };
(async () => { const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.t74save.json') && x.includes(FILTER)).sort()) { const name = f.replace('.t74save.json', ''), t0 = Date.now(), errs = []; const ctx = await br.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
    let row; try { const a = JSON.parse(fs.readFileSync(path.join(dir, name + '.look.json')));
      const title = async (re) => { await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction((s) => new RegExp(s).test(document.body?.innerText ?? ''), re, { timeout: 120000, polling: 500 }); };
      const press = async (t) => { const b = await p.getByText(t, { exact: true }).first().boundingBox({ timeout: 20000 }); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(1.2); };
      await title('Profiles & saves'); await press('Profiles & saves'); await press('Slot 1'); const [ch] = await Promise.all([p.waitForEvent('filechooser', { timeout: 20000 }), press('Import')]); await ch.setFiles(path.join(dir, f)); await sleep(2.5);
      await title('Continue'); await p.keyboard.press('Enter', { delay: 500 }); await p.waitForFunction(() => window.__T74?.screen === 'play' && window.__T74.player.active, null, { timeout: 90000, polling: 500 }); await sleep(5);
      const b = await p.evaluate(look); await p.screenshot({ path: path.join(shots, name + '.jpg'), type: 'jpeg', quality: 75 }); row = { name, bad: compare(a, b), a, b }; } catch (e) { row = { name, bad: ['FAILED ' + e.message.slice(0, 160)] }; }
    row.errs = errs; row.s = Math.round((Date.now() - t0) / 1000); fs.appendFileSync(path.join(OUT, 'sweep.jsonl'), JSON.stringify(row) + '\n'); console.log(`${row.bad.length ? 'BAD ' : 'ok  '} ${name} (${row.s} s) ${row.bad.join('; ')} ${errs[0] ?? ''}`); await ctx.close(); }
  await br.close(); })();
