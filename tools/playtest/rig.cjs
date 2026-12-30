#!/usr/bin/env node
/**
 * PLAYTEST RIG: one browser with one running game that stays open, driven a call at a time like a player at a desk.
 *   node tools/playtest/rig.cjs <dist dir> <out dir> <port> [query string]      env: BASE=<url of another rig's server> VIEW=960x540 DPR=1 GPU=1 PAD=1 PROFILE=<dir>
 *   curl -s localhost:<port> --data-binary 'await hold("w", 3); return await shot("street")'
 * The body is the inside of an async function. Every input is a real CDP key or mouse event, except mouse look: CDP mouse events
 * carry no movementX under pointer lock, so look() dispatches mousemove with movementX on the locked element.
 * state() READS the game for the report; nothing here writes to it.
 */
const { chromium } = require('playwright'), { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const [DIST, OUT, PORT, QS = 'webgl=1&quality=low'] = process.argv.slice(2);
if (!PORT) { console.error('usage: rig.cjs <dist> <out> <port> [query]'); process.exit(2); }
const VIEW = (process.env.VIEW ?? '960x540').split('x').map(Number), GPU = process.env.GPU === '1', WEB = Number(PORT) + 1000;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = process.env.BASE ? null : spawn('npx', ['vite', 'preview', '--port', String(WEB), '--strictPort', '--outDir', path.resolve(DIST), '--bypass-lock'], { stdio: 'ignore', detached: true });
  const base = process.env.BASE ?? `http://localhost:${WEB}/`;
  for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 300)); }
  const args = GPU ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  args.push('--enable-precise-memory-info', '--autoplay-policy=user-gesture-required');
  const o = { viewport: { width: VIEW[0], height: VIEW[1] }, deviceScaleFactor: Number(process.env.DPR ?? 1) };
  // a persistent profile, so a closed and reopened tab still has its saves
  // channel 'chromium': the default headless shell floods a page that has the mouse locked with mouse events (found by PERF)
  const ctx = await chromium.launchPersistentContext(process.env.PROFILE ?? path.join(OUT, 'profile'), { channel: 'chromium', args, ...o });
  const p = ctx.pages()[0] ?? await ctx.newPage(), cdp = await ctx.newCDPSession(p), t0 = Date.now(), errs = [];
  const note = (k, t) => { const e = `[${((Date.now() - t0) / 1000).toFixed(0)}s] ${k}: ${String(t).slice(0, 400)}`; errs.push(e); fs.appendFileSync(path.join(OUT, 'console.log'), e + '\n'); };
  p.on('pageerror', (e) => note('pageerror', e.stack ?? e.message)); p.on('crash', () => note('CRASH', 'the tab died'));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') note(m.type(), m.text() + (/Failed to load/.test(m.text()) ? ' ' + (m.location().url ?? '').replace(base, '/') : '')); });
  p.on('response', (r) => { if (r.status() >= 400) note('http', `${r.status()} ${r.url().replace(base, '/')}`); });
  if (GPU && process.env.PROBE) await p.addInitScript({ path: process.env.PROBE });
  // a standard-mapping controller the script can move: pad({ axes: [0,-1,0,0], buttons: { 0: 1 } })
  if (process.env.PAD === '1') await p.addInitScript(() => {
    const g = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index: 0, connected: false, mapping: 'standard', axes: [0, 0, 0, 0], timestamp: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), vibrationActuator: { playEffect: async () => 'complete', reset: async () => 'complete' } };
    window.__pad = g; navigator.getGamepads = () => (g.connected ? [g, null, null, null] : [null, null, null, null]);
  });
  const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const ev = (fn, a, ms = 30000) => Promise.race([p.evaluate(fn, a), sleep(ms / 1000).then(() => { throw new Error(`the page did not answer in ${ms / 1000} s`); })]);
  const A = {
    p, ctx, cdp, ev, sleep, errs, base, fs,
    open: (qs = QS) => p.goto(base + (qs ? '?' + qs : ''), { waitUntil: 'commit' }),
    /** text on the page a player could read, and the buttons */
    text: () => ev(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 2500)),
    click: async (re, n = 0) => { const b = p.getByText(new RegExp(re, 'i')).nth(n); const x = await b.boundingBox({ timeout: 15000 }); if (!x) throw new Error('not on screen: ' + re); await p.mouse.click(x.x + x.width / 2, x.y + x.height / 2); return x; },
    tap: async (k, s = 0.15) => { await p.keyboard.down(k); await sleep(s); await p.keyboard.up(k); },
    /** hold keys for s seconds of the game's own frames (dt is capped, so wall time runs ahead of the game here) */
    hold: async (ks, s) => { ks = [].concat(ks); for (const k of ks) await p.keyboard.down(k); await sleep(s); for (const k of ks.reverse()) await p.keyboard.up(k); },
    look: async (dx, dy = 0) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 200)); for (let i = 0; i < n; i++) await ev(([x, y]) => (document.pointerLockElement ?? document.querySelector('canvas')).dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true })), [dx / n, dy / n]); },
    pad: (s) => ev((s) => { const g = window.__pad; if ('connected' in s) { g.connected = s.connected; const e = new Event(s.connected ? 'gamepadconnected' : 'gamepaddisconnected'); e.gamepad = g; window.dispatchEvent(e); } if (s.axes) g.axes = s.axes; for (const [i, v] of Object.entries(s.buttons ?? {})) g.buttons[i] = { pressed: v > 0.3, touched: v > 0, value: v }; g.timestamp = performance.now(); }, s),
    shot: async (name, q = 80) => { const f = path.join(OUT, `${name}.jpg`); const r = await Promise.race([cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: q }), sleep(40).then(() => null)]); if (!r) throw new Error('no screenshot in 40 s'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; },
    state: () => ev(() => { const T = window.__T74; if (!T) return { boot: true }; const P = T.player?.pos, m = T.missions?.active, r = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);
      return { screen: T.screen, pos: P && [r(P.x), r(P.y), r(P.z)], driving: !!T.driving?.driving, locked: !!document.pointerLockElement, fps: T.prof?.fps, objective: m && m.def.id + '#' + m.idx, heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576), keys: Object.keys(T).length }; }),
    errors: () => errs.splice(0),
  };
  const run = Object.getPrototypeOf(async () => {}).constructor;
  http.createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', async () => {
    let out; const t = Date.now(); try { out = await new run(...Object.keys(A), b)(...Object.values(A)); } catch (e) { out = { error: e.message.slice(0, 600) }; }
    s.end((typeof out === 'string' ? out : JSON.stringify(out, null, 1) ?? 'ok') + `\n(${((Date.now() - t) / 1000).toFixed(1)} s)\n`); }); }).listen(Number(PORT));
  const quit = async () => { try { await ctx.close(); } catch {} try { if (srv) process.kill(-srv.pid); } catch {} process.exit(0); };
  process.on('SIGTERM', quit); process.on('SIGINT', quit);
  await A.open(); console.log('ready on', PORT, base + '?' + QS);
})().catch((e) => { console.error(e); process.exit(1); });
