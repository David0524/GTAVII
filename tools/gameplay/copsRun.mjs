/**
 * Real blows at a passer-by in the running game, then he stands still or runs: who calls, who comes, what they do. Pictures and a log.
 *   node tools/gameplay/copsRun.mjs <out dir> [part of a case's name] [seconds per case]       (needs a build in dist/)
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from '../food/serve.mjs';
const out = process.argv[2], CAP = 1000 * +(process.argv[4] ?? 420); fs.mkdirSync(out, { recursive: true }); const own = await serve('dist'), t0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const JOBS = [['eighth_day_still', -869, -1218, '14:00', false], ['eighth_day_run', -869, -1218, '14:00', true], ['broadway_night_still', -150, -420, '23:00', false], ['broadway_night_run', -150, -420, '23:00', true]].filter((j) => !process.argv[3] || j[0].includes(process.argv[3]));
try {
  for (const [name, x, z, time, run] of JOBS) {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(400000); p.on('pageerror', (e) => say('[pageerror]', e.message.slice(0, 300)));
    await p.goto(`${own.url ?? own}/?webgl=1&quality=low&title=0&story=0&seed=1974&at=${x},${z},0&time=${time}&adaptive=0&autoq=0&sound=0`); await p.waitForFunction(() => window.__T74?.gameplay?.g?.player && window.__T74.player.active, null); await p.waitForTimeout(25000);
    await p.evaluate(() => { const T = window.__T74, g = T.gameplay.g, P = g.policeSys, L = (window.__log = []), t = () => +(P.time - window.__t0).toFixed(1); window.__t0 = P.time; for (const k of ['reportFiled', 'dispatched', 'crewOut', 'spotted', 'stop', 'pursuit', 'arrested', 'cleared', 'runDown']) P.on(k, (e) => L.push([k, t(), e?.report?.kinds?.join() ?? e?.unit?.kind ?? e?.unit ?? '']));
      g.melee.on('hit', (e) => { if (e.attacker === g.player.id) L.push(['blow', t(), e.target]); }); g.melee.on('whiff', (e) => { if (e.id === g.player.id) L.push(['missed', t(), e.why]); });
      const f = T.postfx, r = f.render; let d = 0; f.render = function (...a) { const n = performance.now(); if (n - d < (window.__every ?? 2500)) return undefined; d = n; return r.apply(f, a); }; }); // (nobody looks between two pictures)
    const st = () => p.evaluate(() => { const T = window.__T74, g = T.gameplay.g, P = T.player.pos, v = window.__man === undefined ? null : [...T.sim.peds].find((q) => q.id === window.__man); return { t: +(g.policeSys.time - window.__t0).toFixed(0), p: [P.x, P.z].map((v) => +v.toFixed(0)), phase: g.policeSys.phase('player'), man: v ? `${v.state} ${Math.round(g.healthSys.state(`ped:${v.id}`)?.hp ?? -1)}` : 'gone', units: [...g.policeSys.units.values()].filter((u) => u.report !== null).map((u) => `${u.kind}:${u.state}@${Math.hypot(u.x - P.x, u.z - P.z).toFixed(0)}`) }; });
    let shots = 0; const shot = async (why) => { await p.screenshot({ path: `${out}/${name}_${String(shots++).padStart(2, '0')}.png` }); say(name, why, JSON.stringify(await st())); };
    for (let i = 0; i < 9; i++) { // up to the nearest, facing him, and the fist, until he lies there
      const s = await p.evaluate(() => { const T = window.__T74, P = T.player.pos, L = [...T.sim.peds].filter((q) => !/cop|officer/.test(q.archetype) && q.state !== 'dead' && (window.__man === undefined || q.id === window.__man)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (!L) return 'gone'; window.__man = L.id; if (L.state === 'down') return 'down'; const h = Math.atan2(-(L.x - P.x), -(L.z - P.z)); T.player.teleport(L.x + Math.sin(h) * 0.9, L.y + 0.1, L.z + Math.cos(h) * 0.9, h); T.orbit.yaw = h; return L.state; });
      if (s === 'down' || s === 'gone') break; await p.waitForTimeout(300); await p.keyboard.press('KeyV', { delay: 350 }); await p.waitForTimeout(500);
    }
    await p.evaluate(() => { const T = window.__T74, v = [...T.sim.peds].find((q) => q.id === window.__man), P = T.player.pos; if (v) { const h = Math.atan2(-(v.x - P.x), -(v.z - P.z)); T.player.teleport(v.x + Math.sin(h) * 2.2, v.y + 0.1, v.z + Math.cos(h) * 2.2, h); T.orbit.yaw = h; } }); await p.waitForTimeout(3500); // (a step back: is he lying there?)
    await shot('after the blows'); let last = Date.now(), ran = false; const w0 = Date.now();
    while (Date.now() - w0 < CAP) {
      const s = await st(), near = s.units.some((u) => /foot/.test(u) && +u.split('@')[1] < 14); if ((near && Date.now() - last > 6000) || Date.now() - last > 60000) { last = Date.now(); if (shots < 16) await shot(near ? 'police near' : '…'); }
      if (run && !ran && s.units.some((u) => /pursuit|approach|encounter|suspicious/.test(u))) { ran = true; await p.evaluate(() => { window.__T74.orbit.yaw += Math.PI; }); await p.keyboard.down('ShiftLeft'); await p.keyboard.down('KeyW'); say(name, 'he runs'); }
      if (await p.evaluate(() => window.__log.some((e) => e[0] === 'arrested' || e[0] === 'cleared'))) break; await p.waitForTimeout(1500);
    }
    await p.waitForTimeout(3000); await shot('end'); say(name, JSON.stringify(await p.evaluate(() => window.__log.slice(0, 60)))); await p.close();
  }
} catch (e) { say('ERR', e.message.slice(0, 500)); process.exitCode = 1; } finally { await b.close(); own.close?.(); }
