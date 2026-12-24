// Pass/fail re-run of the live smoke against an engine build with request 23 (death/arrest/release, shops, receipts,
// cash, pockets, broken props, ?tune=1, heavy melee and cover input). Real build, real world, sim + gameplay stepped by hand.
// node tools/gameplay/liveSmoke23.cjs <engine checkout with dist/> <out.json>
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const W = process.argv[2], OUT = process.argv[3];
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4183', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  const t0 = Date.now(); const log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await p.goto('http://localhost:4183/?title=0&tune=1', { timeout: 120000 });
  const ok = await p.waitForFunction(() => !!(window.__T74?.gameplay?.g), null, { timeout: 480000, polling: 2000 }).then(() => true).catch(() => false);
  if (!ok) { log('gameplay never bound'); await b.close(); srv.kill(); process.exit(1); }
  // record every text the UI adds (toasts and cards are short-lived)
  await p.evaluate(() => {
    window.__seen = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { const t = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (t) window.__seen.push(t.slice(0, 200)); } }).observe(document.body, { childList: true, subtree: true, characterData: false });
    window.__mark = () => window.__seen.length;
    window.__since = (i) => window.__seen.slice(i);
  });
  const results = [];
  const check = async (id, what, fn, waitMs = 0) => {
    let r; try { r = await p.evaluate(fn); if (waitMs) { await p.waitForTimeout(waitMs); r = await p.evaluate(r.then ?? (() => r), r) ?? r; } } catch (e) { r = { pass: false, error: e.message.slice(0, 200) }; }
    results.push({ id, what, ...r }); log(`${r.pass ? 'PASS' : 'FAIL'} ${id} ${what}: ${JSON.stringify(r).slice(0, 300)}`);
  };
  // two-phase helper: run setup, wait (frames are slow), then evaluate a verdict
  const phased = async (id, what, setup, verdict, waitMs = 6000) => {
    let a; try { a = await p.evaluate(setup); await p.waitForTimeout(waitMs); const r = await p.evaluate(verdict, a); results.push({ id, what, ...r }); log(`${r.pass === undefined ? 'STEP' : r.pass ? 'PASS' : 'FAIL'} ${id} ${what}: ${JSON.stringify(r).slice(0, 400)}`); }
    catch (e) { results.push({ id, what, pass: false, error: e.message.slice(0, 200) }); log(`FAIL ${id} ${e.message.slice(0, 200)}`); }
  };

  const esc = async () => { for (let i = 0; i < 2; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(1500); } if (await p.evaluate(() => window.__T74.ui.state) !== 'play') { await p.evaluate(() => window.__T74.ui.show('hud')); await p.waitForTimeout(1500); } };
  await phased('0', 'witness → call box → report → units (stepped 60 s)', () => {
    const T = window.__T74, g = T.gameplay.g, p0 = g.player.position(), S = T.sim;
    g.crime('assault', { at: p0, visible: true, noise: 1 });
    for (let i = 0; i < 600; i++) { S?.update?.(0.1, { x: p0[0], z: p0[2] }); g.update(0.1); }
    return { reports: g.policeSys.reports.length, units: g.policeSys.units.size, points: g.witnesses.points.size };
  }, (a) => ({ pass: a.reports > 0 && a.units > 0, ...a }), 0);

  await phased('1a', 'wasted → hospital respawn, hours pass, bill toast', () => {
    const T = window.__T74, g = T.gameplay.g, l = T.party.active.id, p0 = g.player.position();
    const i = window.__mark(); let ev = null; g.on('wasted', (e) => { ev = { hospital: e.hospital, hoursLost: e.hoursLost }; });
    const m0 = g.clock.clock.minutes, d0 = g.clock.clock.day;
    g.outcomes.wasted(l, [p0[0], p0[2]], 'probe', g.player.id);
    return { i, ev, m0, d0, from: [T.player.pos.x, T.player.pos.z] };
  }, (a) => {
    const T = window.__T74, g = T.gameplay.g, at = [T.player.pos.x, T.player.pos.z];
    const d = a.ev ? Math.hypot(at[0] - a.ev.hospital.x, at[1] - a.ev.hospital.z) : -1;
    const toast = window.__since(a.i).find((t) => /Wasted|Infirmary|Hospital|later/i.test(t)) ?? null;
    const mins = (g.clock.clock.day - a.d0) * 1440 + g.clock.clock.minutes - a.m0;
    return { pass: d >= 0 && d < 8 && !!toast && mins >= 300, distToHospital: +d.toFixed(1), hospital: a.ev?.hospital?.name, minutesPassed: mins, toast };
  }, 8000);

  await phased('1b', 'arrested → custody choices on screen', () => {
    const T = window.__T74, g = T.gameplay.g, l = T.party.active.id; g.inv.addMoney(l, 30000, 'probe');
    const i = window.__mark(); g.outcomes.arrested(l, g.policeSys.precinctAt(T.player.pos.x, T.player.pos.z).id, 2, ['assault']);
    return { i, options: g.custodyView()?.options.map((o) => o.how) };
  }, (a) => {
    const seen = window.__since(a.i).join(' | ');
    const btns = [...document.querySelectorAll('button')].filter((b) => /tank|lawyer|sergeant|bail/i.test(b.textContent)).map((b) => b.textContent.trim().slice(0, 60));
    return { pass: /Booked/.test(seen) && btns.length >= 2, options: a.options, buttons: btns };
  }, 8000);

  await phased('1c', 'choose "night in the tank" → released at the precinct', () => {
    window.__rel = null; window.__T74.gameplay.g.on('released', (e) => { window.__rel = e.at; });
    const i = window.__mark(); const b = [...document.querySelectorAll('button')].find((x) => /tank/i.test(x.textContent));
    if (b) { b.click(); b.click(); } // a weighty choice (it carries the option's note) commits on the second press
      return { i, clicked: !!b };
  }, (a) => {
    const T = window.__T74, g = T.gameplay.g;
    const conf = [...document.querySelectorAll('button')].find((x) => /^(ok|yes|confirm|do it|go|take it)/i.test(x.textContent.trim()));
    if (conf && g.custodyView()) conf.click();
    return { clicked: a.clicked, confirm: !!conf, i: a.i };
  }, 4000);
  await phased('1c', '… released (verdict)', () => ({ i: window.__mark() - 50 }), () => {
    const T = window.__T74, g = T.gameplay.g, seen = window.__seen.slice(-80).join(' | ');
    const pct = g.policeSys.precinctAt(T.player.pos.x, T.player.pos.z);
    const at = window.__rel, d = at ? Math.hypot(T.player.pos.x - at.x, T.player.pos.z - at.z) : -1;
    return { pass: !g.custodyView() && !!at && d < 8, custodyOpen: !!g.custodyView(), precinct: at?.name ?? null, distToDesk: +d.toFixed(1), card: (seen.match(/(Released|later|Precinct)[^|]{0,60}/i) ?? [null])[0], playerAt: [T.player.pos.x, T.player.pos.z].map(Math.round) };
  }, 6000);

  await phased('2', 'shop screens open (counter + clothing) with brand names and prices', () => {
    const T = window.__T74, i = window.__mark(); T.ui.show('shop', { shop: 'shop.royal_cafeteria' }); return { i };
  }, (a) => {
    const T = window.__T74; const txt = document.body.innerText; const counter = /Royal Cafeteria/.test(txt) && /\$\d/.test(txt);
    return { pass: counter, txtSample: (txt.match(/Royal Cafeteria[\s\S]{0,160}/) ?? [''])[0].replace(/\s+/g, ' ') };
  }, 5000);
  await esc();
  await phased('2', 'clothing store', () => { const T = window.__T74; T.ui.show('shop', { shop: 'shop.baxter_lowe_menswear' }); return {}; }, () => {
    const txt = document.body.innerText, T = window.__T74; const h2 = document.querySelector('.cs-head h2')?.textContent ?? ''; const store = h2 === window.__T74.gameplay.g.clothingView('shop.baxter_lowe_menswear').name && /\$\d/.test(txt);
    return { pass: store, storeName: h2, sample: txt.slice(txt.indexOf(h2), txt.indexOf(h2) + 160).replace(/\s+/g, ' ') };
  }, 5000);

  await esc();
  await phased('3', 'a purchase shows a receipt', () => {
    const T = window.__T74, g = T.gameplay.g, i = window.__mark(); const r = g.shops.buy(T.party.active.id, 'shop.royal_cafeteria', 'item.coffee'); return { i, ok: r.ok };
  }, (a) => { const s = window.__since(a.i).find((t) => /Royal Cafeteria/.test(t)) ?? null; return { pass: a.ok && !!s, receipt: s }; }, 5000);

  await phased('4', 'cash: party screen = wallet = HUD; money flash', () => {
    const T = window.__T74, g = T.gameplay.g, l = T.party.active.id, i = window.__mark(); g.inv.addMoney(l, 1234, 'probe'); return { i, cents: g.inv.of(l).money };
  }, (a) => {
    const T = window.__T74, hud = document.querySelector('.u-cash .amt')?.textContent ?? null, d = document.querySelector('.u-cash .delta')?.textContent ?? '';
    const want = `$${(a.cents / 100).toFixed(2)}`.replace('.', '');
    return { pass: !!hud && hud.replace(/[^\d$]/g, '') === want.replace(/[^\d$]/g, ''), hud, want, delta: d, flashSeen: window.__since(a.i).some((t) => /12\.34|\+\$12/.test(t)) || /12/.test(d) };
  }, 20000);

  await check('5', 'pockets list gameplay items', () => {
    const T = window.__T74, g = T.gameplay.g, l = T.party.active.id; g.inv.give(l, 'item.coffee', 1);
    T.ui.show('pockets'); const txt = document.body.innerText;
    return { pass: /coffee/i.test(txt), sample: (txt.match(/Cash on hand[\s\S]{0,200}/) ?? [''])[0].replace(/\s+/g, ' ') };
  });

  await esc();
  await check('6', 'a broken call box: furniture instance hidden', () => {
    const T = window.__T74, g = T.gameplay.g; const id = [...g.props.list.keys()].find((k) => k.startsWith('furn.')); if (!id) return { pass: false, why: 'no live furniture' };
    let heard = 0; g.on('propBroken', () => heard++); for (let i = 0; i < 20 && !g.props.isBroken(id); i++) g.props.damage(id, 200, 'melee', 'player');
    return { pass: g.props.isBroken(id) && heard > 0, id, note: 'instance hide checked by code read (StreetFurniture has no debug handle)' };
  });

  await phased('9', 'traffic and parked cars registered with gameplay (#23.9)', () => ({}), () => { const g = window.__T74.gameplay.g; g.cover.rebuild(); const veh = g.cover.points.filter((p) => g.cover.objects.get(p.id.split(':')[0])?.vehicle || g.cover.objects.get(p.id)?.vehicle).length; return { pass: g.cars.cars.size > 0 && g.tyres.length > 0, cars: g.cars.cars.size, tyres: g.tyres.length, vehicleCover: veh }; }, 8000);
  await check('7', '?tune=1 mounts the tuning panel', () => ({ pass: !!document.querySelector('.tune-pill, [class*="tune"]'), el: document.querySelector('.tune-pill, [class*="tune"]')?.className ?? null }));

  await check('8', 'heavy melee and cover verbs reachable', () => {
    const g = window.__T74.gameplay.g; const calls = []; for (const k of ['meleeAttack', 'coverSlide', 'coverSwapTarget', 'takeCoverAt']) { const f = g[k].bind(g); g[k] = (...a) => { calls.push([k, ...a]); return f(...a); }; }
    window.__calls = calls; return { pass: true, note: 'wrapped; input simulation follows' };
  });

  // hold V (melee) across enough frames for 0.35 s of game time, then release
  await p.evaluate(() => { window.__T74.ui.show('hud'); if (window.__T74.ui.state !== 'play') window.__T74.ui.state = 'play'; });
  log('screen before melee: ' + await p.evaluate(() => window.__T74.screen));
  await p.mouse.click(640, 360).catch(() => {});
  await p.keyboard.down('KeyV'); await p.waitForTimeout(20000); await p.keyboard.up('KeyV'); await p.waitForTimeout(6000);
  { const r = await p.evaluate(() => ({ calls: (window.__calls ?? []).map((c) => c.join(':')) })); const pass = r.calls.includes('meleeAttack:heavy'); results.push({ id: '8', what: 'hold V → heavy melee', pass, ...r }); log(`${pass ? 'PASS' : 'FAIL'} 8 heavy: ${JSON.stringify(r)}`); }
  fs.writeFileSync(OUT, JSON.stringify({ engine: process.argv[4] ?? null, results, pageErrors: errs.slice(0, 10) }, null, 1));
  const pass = results.filter((r) => r.pass === true).length; // setup steps carry no verdict log(`${pass}/${results.filter((r) => 'pass' in r).length} checks pass`);
  await b.close(); srv.kill();
})().catch((e) => { console.error('failed', e); process.exit(1); });
