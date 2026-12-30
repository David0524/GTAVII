// legsLab.cjs <tree> <save> <out dir> <json file>: [{name, from:[x,y,z], to:[x,y,z], radius, js}] set down there, walk by the bot's legs, a picture and where he got
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [W, SAVE, OUT, J, LEGS] = process.argv.slice(2), PORT = 5110 + Math.floor(Math.random() * 40); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true }), kill = () => { try { process.kill(-srv.pid); } catch {} }; process.on('exit', kill);
  const U = `http://localhost:${PORT}/`; for (let i = 0; i < 90; i++) { try { if ((await fetch(U)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), sleep = (ms) => p.waitForTimeout(ms);
  const ev = (f, a) => p.evaluate(f, a).catch((e) => ({ __err: e.message.slice(0, 200) })), gameT = () => ev(() => window.__T74.gameplay?.g?.time ?? 0), tap = async (k) => { await p.keyboard.down(k); await sleep(150); await p.keyboard.up(k); };
  await p.goto(`${U}?webgl=1&quality=low&dpr=0.5&seed=1974`); await p.waitForFunction(() => window.__T74?.host?.saves, null, { timeout: 200000 });
  await p.evaluate((t) => window.__T74.host.saves.importToSlot(t, 'slot-1'), fs.readFileSync(SAVE, 'utf8')); await p.reload(); await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 200000 });
  await p.getByText(/^continue/i).first().waitFor({ timeout: 200000 }); await ev(() => [...document.querySelectorAll('button')].find((q) => /^continue/i.test(q.textContent.trim())).click()); await p.waitForFunction(() => window.__T74.screen === 'play' && window.__T74.missions, null, { timeout: 200000 });
  await ev(() => { const m = window.__T74.missions; if (m.active) m.abandon(); m.update = () => {}; });
  const L = require(path.resolve(LEGS))({ p, ev, sleep, gameT, tap, draw: async () => true });
  for (const c of JSON.parse(fs.readFileSync(J, 'utf8'))) {
    if (c.near) { await ev(([x, z]) => { const T = window.__T74; T.player.teleport(x, 5, z, 0); T.player.active = false; }, c.near); for (let i = 0; i < 60 && (await ev(() => window.__T74.player.active)) !== true; i++) await sleep(500); await sleep(6000); }
    await ev(([x, y, z]) => { const T = window.__T74; T.player.teleport(x, y, z, 0); T.player.active = false; }, c.from); for (let i = 0; i < 60 && (await ev(() => window.__T74.player.active)) !== true; i++) await sleep(500); await sleep(2500);
    if (c.js) console.log(c.name, 'js', JSON.stringify(await p.evaluate(`(async () => { ${c.js} })()`)).slice(0, 1800));
    const t = { x: c.to[0], z: c.to[2] }; if (c.to[1] !== null) t.y = c.to[1]; const way = []; const iv = setInterval(async () => { const w = await L.where().catch(() => null); if (w) way.push([w.x.toFixed(1), w.y.toFixed(1), w.z.toFixed(1)].join(' ')); }, 1500);
    const r = await L.walkTo(t, { radius: c.radius ?? 1.2, budget: c.budget ?? 40, run: false, route: !!c.route }); clearInterval(iv); fs.writeFileSync(path.join(OUT, `${c.name}.jpg`), await p.screenshot({ type: 'jpeg', quality: 70 })); console.log(c.name, JSON.stringify(r), way.join(' | ').slice(0, 1200));
  }
  await b.close(); kill(); process.exit(0);
})().catch((e) => { console.error('FAILED', e.message.slice(0, 400)); process.exit(1); });
