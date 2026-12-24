// Live smoke of the REAL game build (not the test scene): node tools/gameplay/liveSmoke.cjs <engine checkout with dist/> <out.png>. Steps gameplay+sim by hand (SwiftShader renders far below 1 fps).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const W = process.argv[2], OUT = process.argv[3];
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4181', '--strictPort'], { cwd: W, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 8000));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const logs = []; p.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`.slice(0, 240)));
  const t0 = Date.now(); const log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
  await p.goto('http://localhost:4181/?title=0' + (process.argv[4] ?? ''), { timeout: 120000 });
  const ok = await p.waitForFunction(() => !!(window.__T74?.gameplay?.g), null, { timeout: 480000, polling: 2000 }).then(() => true).catch(() => false);
  log(`gameplay bound: ${ok}`); if (!ok) { await b.close(); srv.kill(); return; }
  const out = {};
  const ev = (name, fn) => p.evaluate(fn).then((r) => { out[name] = r; log(`${name}: ${JSON.stringify(r).slice(0, 400)}`); }).catch((e) => { out[name] = 'ERR ' + e.message.slice(0, 200); log(`${name}: ERR ${e.message.slice(0, 200)}`); });
  await p.evaluate(() => { const g = window.__T74.gameplay.g; window.__ev = []; for (const k of ['wasted', 'arrested', 'released', 'notice', 'receipt', 'purchase', 'reportFiled', 'dispatch', 'stealth']) g.on(k, (e) => window.__ev.push({ k, kind: e?.kind, at: Math.round(performance.now()) })); });
  await ev('furniture', () => { const g = window.__T74.gameplay.g; g.update(0.01); g.cover.rebuild(); return { reportPoints: g.witnesses.points.size, liveProps: g.props.list.size, coverPoints: g.cover.points.length, toggleCover: !!g.toggleCover(null) }; });
  await ev('steppedCrime', () => { const T = window.__T74, g = T.gameplay.g, p0 = g.player.position(); const t0 = g.time; g.crime('assault', { at: p0, visible: true, noise: 1 }); const seen = []; g.on('reportFiled', (e) => seen.push('report')); g.on('dispatch', (e) => seen.push('dispatch')); g.on('crimeWitnessed', () => seen.push('witnessed')); g.on('witness', (e) => seen.push('w:' + e.kind + (e.to ? ':' + e.to : '')));
    const marks = {}; const S = T.sim; for (let i = 1; i <= 900; i++) { try { S?.update?.(0.1, { x: p0[0], z: p0[2] }); } catch (e) { seen.push('simErr ' + String(e).slice(0, 60)); } g.update(0.1); if (i % 150 === 0) marks[i / 10 + 's'] = { reports: g.policeSys.reports.length, units: g.policeSys.units.size, phase: g.policeSys.phase('player') }; }
    return { advanced: +(g.time - t0).toFixed(1), marks, seen: [...new Set(seen)], counts: seen.length }; });
  await ev('witnessState', () => { const g = window.__T74.gameplay.g; return [...g.witnesses.list.values()].slice(0, 6).map((w) => ({ id: w.id, state: w.state, target: w.target?.id ?? null })); });
  await ev('steppedWasted', () => { const T = window.__T74, g = T.gameplay.g, l = T.party.active.id, p0 = g.player.position(); let ev = null; g.on('wasted', (e) => { ev = { paid: e.paid, hoursLost: e.hoursLost, checkpoint: e.checkpoint }; }); g.outcomes.wasted(l, [p0[0], p0[2]], 'probe', g.player.id); for (let i = 0; i < 30; i++) g.update(0.1); const p1 = g.player.position(), bodyP = [T.player.pos.x, T.player.pos.z]; return { ev, gameplayPlayerMoved: Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(1), body: bodyP.map(Math.round), clockMin: T.ui?.host?.clock?.().minutes ?? null }; });
  require('fs').writeFileSync(OUT.replace(/\\.png$/, '.json'), JSON.stringify({ out, logs }, null, 1));
  await b.close(); srv.kill();
})().catch((e) => { console.error('probe failed', e); process.exit(1); });
