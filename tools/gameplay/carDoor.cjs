/**
 * In and out of a parked car in the real game: by the keyboard's F standing (three times), F while it rolls (one press, it brakes and he is out), and by a controller's Y.
 *   node tools/gameplay/carDoor.cjs <built checkout> <out dir> [save.json]
 */
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [W, OUT, SAVE = 'docs/bot_saves/before_M15_wire.json'] = process.argv.slice(2), PORT = 5900 + (process.pid % 90), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true }); await sleep(6000);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); let bad = 0;
  try {
    await p.addInitScript(() => { const g = (window.__pad = { id: 'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)', index: 0, connected: false, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }); navigator.getGamepads = () => (g.connected ? [g, null, null, null] : [null, null, null, null]); });
    const url = `http://localhost:${PORT}/?webgl=1&quality=low&dpr=0.5&seed=1974`, ev = (f, a) => p.evaluate(f, a);
    await p.goto(url, { timeout: 180000 }); await p.waitForFunction(() => window.__T74?.host?.saves, null, { timeout: 600000, polling: 500 }); await ev((t) => window.__T74.host.saves.importToSlot(t, 'slot-1'), fs.readFileSync(SAVE, 'utf8')); await p.reload({ timeout: 180000 });
    await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 600000, polling: 1000 }); await p.getByText(/^continue/i).first().waitFor({ timeout: 600000 }); await ev(() => [...document.querySelectorAll('button')].find((x) => /^continue/i.test(x.textContent.trim())).click());
    await p.waitForFunction(() => window.__T74.screen === 'play', null, { timeout: 600000, polling: 1000 }); await p.mouse.click(640, 360); await sleep(8000);
    const st = () => ev(() => { const T = window.__T74, D = T.driving, v = D.car?.v; return { in: !!D.driving, v: v ? +v.speed.toFixed(2) : null, leaving: D.leaving, key: T.host.interactable()?.label ?? null, prompts: (T.host.prompts?.() ?? []).map((q) => q[1]) }; });
    const until = async (want, s) => { for (let i = 0; i < s * 2; i++) { if ((await st()).in === want) return true; await sleep(500); } return false; };
    const say = async (what, ok) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, JSON.stringify(await st())); };
    const f = async () => { await p.keyboard.down('KeyF'); await sleep(150); await p.keyboard.up('KeyF'); };
    // (only to begin with: beside the nearest parked car. Everything after that is keys and buttons)
    const near = await ev(() => { const T = window.__T74, P = T.player.pos, c = T.sim.parkedCars(P.x, P.z, 160).map((q) => ({ q, d: Math.hypot(q.x - P.x, q.z - P.z) })).sort((a, z) => a.d - z.d)[0]?.q; if (!c) return null; const s = T.sim.sidewalkSpot?.(c.x, c.z, 12) ?? { x: c.x + 2, z: c.z }; const d = Math.hypot(s.x - c.x, s.z - c.z) || 1, k = Math.min(1, 2 / d); T.player.teleport(c.x + (s.x - c.x) * k, P.y + 0.4, c.z + (s.z - c.z) * k, 0); return [c.x, c.z]; }); console.log('car at', near); await sleep(5000); console.log('  beside it', JSON.stringify(await st()));
    for (let k = 1; k <= 3; k++) { await f(); await say(`F in, ${k}`, await until(true, 25)); await sleep(5000); await f(); await say(`F out, ${k}`, await until(false, 25)); await sleep(4000); }
    await p.screenshot({ path: path.join(OUT, 'out_by_f.jpg'), type: 'jpeg', quality: 70 });
    await f(); await until(true, 25); await sleep(4000); await p.keyboard.down('KeyW'); await sleep(6000); await p.keyboard.up('KeyW'); console.log('  rolling', JSON.stringify(await st())); await f(); await say('F out while it rolls, one press', await until(false, 60)); await sleep(4000);
    await ev(() => { window.__pad.connected = true; window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: window.__pad })); }); const y = async (ms = 250) => { await ev(() => { const q = window.__pad.buttons[3]; q.pressed = q.touched = true; q.value = 1; window.__pad.timestamp++; }); await sleep(ms); await ev(() => { const q = window.__pad.buttons[3]; q.pressed = q.touched = false; q.value = 0; window.__pad.timestamp++; }); };
    await sleep(2000); console.log('  controller', JSON.stringify(await st()));
    for (let k = 1; k <= 2; k++) { await y(900); await say(`controller Y in, ${k}`, (await until(true, 15)) || (await (async () => { await y(2500); return until(true, 20); })())); await sleep(5000); await y(900); await say(`controller Y out, ${k}`, await until(false, 30)); await sleep(4000); }
    await p.screenshot({ path: path.join(OUT, 'out_by_y.jpg'), type: 'jpeg', quality: 70 });
  } catch (e) { bad++; console.log('FAIL', String(e).slice(0, 300)); }
  console.log(bad ? `${bad} FAILED` : 'ALL PASS'); await b.close(); try { process.kill(-srv.pid); } catch { /* gone */ } process.exit(bad ? 1 : 0);
})();
