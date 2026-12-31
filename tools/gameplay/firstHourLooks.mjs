/**
 * Three things of the first hour watched in the running game: a knock by a car (and none by a push), Mayhew's talk that waits while the player is in a shop and goes on, both in Mission 1.
 *   node tools/gameplay/firstHourLooks.mjs <out dir> [quality]       (needs a build in dist/)
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from '../food/serve.mjs';
const out = process.argv[2], Q = process.argv[3] ?? 'low'; fs.mkdirSync(out, { recursive: true }); const own = await serve('dist'), t0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(600000); p.on('pageerror', (e) => say('[pageerror]', e.message.slice(0, 300)));
  await p.goto(`${own.url ?? own}/?webgl=1&quality=${Q}&seed=1974&sound=0&adaptive=0&autoq=0`); await p.waitForFunction(() => window.__T74?.gameplay?.g?.player, null); say('up');
  const st = () => p.evaluate(() => { const T = window.__T74, P = T.player.pos, g = T.gameplay.g, a = T.missions?.active; return { ui: T.screen, m: a?.def.id, o: a?.def.objectives[a.idx]?.id, leg: a?.leg, busy: !!a?.busy, p: [P.x, P.z].map((v) => +v.toFixed(1)), in: T.interiors?.inside?.(P.x, P.y + 1, P.z)?.interiorId ?? null, hp: g.healthSys.state('player')?.hp, gt: +g.policeSys.time.toFixed(1), waits: !!T.missions?.talkWaits, lines: (T.lines ?? []).slice(-6).map((l) => `${l.id ?? ''}:${String(l.text ?? l.line ?? l).slice(0, 46)}`) }; });
  let n = 0; const shot = async (w) => { await p.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}_${w}.png` }); say(w, JSON.stringify(await st())); };
  // the page itself steps into the shop in the frame in which his first line begins: with a slow renderer his talk runs ahead of the game
  const id = 'b436s2', d = await p.evaluate(async (id) => { for (;;) { const I = window.__T74.interiors; if (I?.ensure) { await I.ensure(id); const q = I.streetDoors(id)[0]; if (q) return q; } await new Promise((r) => setTimeout(r, 500)); } }, id);
  await p.evaluate((d) => { const T = window.__T74, k = setInterval(() => { const a = T.missions?.active, o = a?.def.objectives[a.idx]; if (T.screen !== 'play' || o?.id !== 'o2' || (T.lines ?? []).length < 1) return; clearInterval(k); const P = T.player.pos; window.__back = [P.x, P.y, P.z]; T.player.teleport(d.x + d.into.x * 1.6, d.y + 0.1, d.z + d.into.z * 1.6, 0); }, 20); }, d);
  for (let i = 0; i < 120; i++) { const s = await st(); if (await p.evaluate(() => !!window.__back)) break; if (s.ui !== 'play') { await p.keyboard.down('Enter'); await p.waitForTimeout(2500); await p.keyboard.up('Enter'); } await p.waitForTimeout(1500); }
  await p.evaluate(() => { const f = window.__T74.postfx, r = f.render; let d = 0; f.render = function (...a) { const n = performance.now(); if (n - d < 2500) return undefined; d = n; return r.apply(f, a); }; }); await shot('gone_in');
  const game = (s) => p.evaluate((s) => new Promise((r) => { const g = window.__T74.gameplay.g, a = g.policeSys.time, w = performance.now(), k = () => (g.policeSys.time - a > s || performance.now() - w > 90000 ? r() : requestAnimationFrame(k)); k(); }), s);
  const tp = (x, y, z) => p.evaluate(([x, y, z]) => { const T = window.__T74; T.player.teleport(x, y, z, 0); }, [x, y, z]); const back = await p.evaluate(() => window.__back);
  await game(3); await shot('in_the_shop'); await game(8); await shot('still_in_the_shop');
  await tp(...back); await game(1); await shot('back'); await game(5); await shot('goes_on'); await game(5); await shot('and_on');
  // the cars: a push at a walking pace, then a real knock, by the sim's own event
  const hit = (v) => p.evaluate((v) => { const g = window.__T74.gameplay.g, a = g.healthSys.state('player').hp; g.onSimCollision({ actor: 'player', vehicle: 1, speed: v, own: v }); return [a, g.healthSys.state('player').hp]; }, v);
  say('pushed at 3.4 m/s', JSON.stringify(await hit(3.4))); await game(2.5); say('knocked at 7 m/s', JSON.stringify(await hit(7))); await p.waitForTimeout(500); await shot('knocked'); await game(25); say('later', JSON.stringify(await st()));
} catch (e) { say('ERR', e.message.slice(0, 500)); process.exitCode = 1; } finally { await b.close(); own.close?.(); }
