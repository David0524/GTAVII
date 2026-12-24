// quit.cjs <tree> <mission number> <step> <out>: new game, that step, quit (reload), Continue; what is on the screen every 5 s
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs');
const [W, NUM, STEP, OUT] = process.argv.slice(2), PORT = 4950 + Math.floor(Math.random() * 40); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true }); process.on('exit', () => { try { process.kill(-srv.pid); } catch {} });
  const B = `http://localhost:${PORT}/`; for (let i = 0; i < 60; i++) { try { if ((await fetch(B)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }), t0 = Date.now(), el = () => Math.round((Date.now() - t0) / 1000);
  p.on('pageerror', (e) => console.log(`[${el()}] PAGEERROR ${e.message.slice(0, 300)}`)); p.on('console', (m) => { if (m.type() === 'error' || /save|continue|slot/i.test(m.text())) console.log(`[${el()}] ${m.type()} ${m.text().slice(0, 250)}`); });
  const see = () => p.evaluate(() => { const T = window.__T74, vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }; return { screen: T?.screen, frozen: T?.ui?.state, mission: T?.missions?.active?.def.id ?? null, step: T?.missions?.active?.def.objectives[T.missions.active.idx]?.id ?? null, buttons: [...document.querySelectorAll('button')].filter(vis).map((x) => x.textContent.trim().slice(0, 30)).slice(0, 9), active: T?.player?.active, cut: T?.ui?.cinema?.playingId ?? null }; }).catch((e) => ({ err: e.message.slice(0, 100) }));
  let last = ''; const say = async () => { const s = await see(), k = JSON.stringify(s); if (k !== last) { console.log(`[${el()}] ${k}`); last = k; } return s; };
  const until = async (f, s) => { const w = Date.now(); for (;;) { const v = await say(); if (f(v)) return true; if (Date.now() - w > s * 1000) return false; await p.waitForTimeout(3000); } };
  const url = '?webgl=1&quality=low&dpr=0.5&seed=1974';
  await p.goto(B + url); await until((s) => s.screen === 'title' && s.buttons?.some((q) => /new game/i.test(q)), 240);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /new game/i.test(x.textContent)).click()); await p.waitForTimeout(2000);
  for (let i = 0; i < 80 && (await say()).screen !== 'play'; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(2500); await p.keyboard.up('Enter'); await p.waitForTimeout(500); }
  console.log(await p.evaluate(([n, at]) => { const T = window.__T74, m = T.missions; if (m.active) m.abandon(); const all = [...m.missions.values()], d = all.find((x) => x.number === n && x.kind !== 'side'), st = m.host.state(); for (const x of all) if (x.kind !== 'side' && x.number < n) st.missions[x.id] = 'done'; if (d.requires?.dateRange) T.worldClock.date = d.requires.dateRange[0]; T.worldClock.minutes = 19 * 60; m.begin(d, d.objectives.findIndex((o) => o.id === at)); return `began ${m.active?.def.id}`; }, [Number(NUM), STEP]));
  await p.waitForTimeout(15000); await say(); await p.screenshot({ path: `${OUT}/1_before.png` });
  console.log(`[${el()}] QUIT`); await p.reload(); await until((s) => s.screen === 'title' && s.buttons?.length, 240); await p.waitForTimeout(3000); await say(); await p.screenshot({ path: `${OUT}/2_title.png` });
  console.log('pressed', await p.evaluate(() => { const q = [...document.querySelectorAll('button')].find((x) => /^continue/i.test(x.textContent.trim())); q?.click(); return q ? { text: q.textContent, disabled: q.disabled, aria: q.getAttribute('aria-disabled') } : null; }));
  await until((s) => s.screen === 'play', 150); await p.waitForTimeout(8000); await say(); await p.screenshot({ path: `${OUT}/3_after.png` }); await b.close(); process.exit(0);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
