/**
 * A brand-new game, a coffee in the first minute, and then up Broadway: does Mayhew come along? (playtest B44)
 *   node tools/gameplay/coffeeWalk.mjs <out dir> [quality] [metres east of the middle of the road]       (needs a build in dist/)
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { serve } from '../food/serve.mjs';
const out = process.argv[2], Q = process.argv[3] ?? 'low'; fs.mkdirSync(out, { recursive: true });
const own = await serve('dist'), t0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(400000); p.on('pageerror', (e) => say('[pageerror]', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') say('[console]', m.text().slice(0, 200)); });
  await p.goto(`${own.url ?? own}/?webgl=1&quality=${Q}&seed=1974&sound=0`); await p.waitForFunction(() => window.__T74?.gameplay?.g?.player, null); say('up');
  const st = () => p.evaluate(() => { const T = window.__T74, P = T.player.pos, g = T.gameplay.g, a = T.missions?.active, l = g.player.lead; return { ui: T.screen, m: a?.def.id, o: a?.def.objectives[a.idx]?.id, busy: !!a?.busy, p: [P.x, P.y, P.z].map((v) => +v.toFixed(1)), in: T.interiors?.inside?.(P.x, P.y + 1, P.z)?.interiorId ?? null, cash: g.inv.ensure(l).money, coffee: g.inv.count(l, 'item.coffee'), prompt: [...document.querySelectorAll('[class*=ctx],[class*=prompt]')].map((e) => e.innerText.replace(/\s+/g, ' ')).filter(Boolean).slice(0, 3) }; });
  const shot = async (n) => { await p.screenshot({ path: `${out}/${n}.png` }); say(n, JSON.stringify(await st())); };
  for (let i = 0; i < 90; i++) { const s = await st(); if (s.ui === 'play' && s.m && s.o !== 'o1' && !s.busy) break; if (i % 8 === 0) say('…', JSON.stringify(s)); if (s.ui !== 'play') { await p.keyboard.down('Enter'); await p.waitForTimeout(2500); await p.keyboard.up('Enter'); } await p.waitForTimeout(1500); }
  await shot('0_first');
  const pos = () => p.evaluate(() => [window.__T74.player.pos.x, window.__T74.player.pos.z]);
  const go = async (x, z, near, max = 90) => { let last = 1e9, still = 0, d = 0; for (let k = 0; k < max; k++) { const [px, pz] = await pos(); d = Math.hypot(x - px, z - pz); if (d < near) break; still = Math.abs(last - d) < 0.03 ? still + 1 : 0; last = d; if (still > 10) break; await p.evaluate((h) => { window.__T74.orbit.yaw = h; }, Math.atan2(-(x - px), -(z - pz))); await p.keyboard.down('KeyW'); await p.waitForTimeout(400); } await p.keyboard.up('KeyW'); return +d.toFixed(2); };
  const id = 'b436s2', D = await p.evaluate(async (id) => { const I = window.__T74.interiors; await I.ensure(id); return I.streetDoors(id); }, id), d = D[0]; say('door', JSON.stringify(D));
  say('to the door', await go(d.out.x + (d.out.x - d.x), d.out.z + (d.out.z - d.z), 0.8)); await p.waitForTimeout(2500); await shot('1_door'); await go(d.out.x, d.out.z, 0.4, 20); await p.waitForTimeout(1500); await shot('1b_at_door');
  say('in', await go(d.x + d.into.x * 0.8, d.z + d.into.z * 0.8, 0.5)); const m = await p.evaluate((id) => window.__T74.interiors.markers(id).find((q) => q.shop), id); say('counter', JSON.stringify(m)); say('at it', await go(m.x, m.z, 0.8)); await p.waitForTimeout(4000); await shot('2_counter');
  await p.keyboard.press('KeyE', { delay: 900 }); await p.waitForTimeout(4000); await shot('3_shop');
  await p.evaluate(() => [...document.querySelectorAll('.u-shop .sh-card')].find((q) => /coffee/i.test(q.innerText))?.click()); await p.waitForTimeout(3000); await shot('4_bought'); await p.keyboard.press('Backspace', { delay: 300 }); await p.waitForTimeout(3000); await shot('5_out');
  // out again and up Broadway without looking round: is he there? (B44)
  const him = () => p.evaluate(() => { const T = window.__T74, P = T.player.pos, a = T.missions?.active; let at = null; T.scene.traverse((o) => { if (!at && o.name?.startsWith('character:char.carl_mayhew:')) at = o.position; }); return { o: a?.def.objectives[a.idx]?.id, leg: a?.leg, stray: a?.stray ? { t: +a.stray.t.toFixed(0), n: a.stray.n, gone: !!a.stray.gone } : null, me: [+P.x.toFixed(0), +P.z.toFixed(0)], away: at ? +Math.hypot(at.x - P.x, at.z - P.z).toFixed(1) : null, line: document.querySelector('[class*=subtitle]')?.innerText?.slice(0, 90) ?? '' }; });
  say('back at the door', await go(d.x, d.z, 0.5, 30)); say('out', await go(d.out.x + (d.out.x - d.x), d.out.z + (d.out.z - d.z), 0.8)); say('him', JSON.stringify(await him())); await shot('6_street');
  const far = Number(process.argv[4] ?? 0), way = [[-14, -31], [-18.6, -116], [-67, -194], [-99, -275]];
  for (const [i, [x, z]] of way.entries()) { say(`way ${i}`, await go(x + (i ? far : 0), z, 3, 160)); say('him', JSON.stringify(await him())); await shot(`7_way${i}`); } say('done');
} catch (e) { say('ERR', e.message.slice(0, 500)); process.exitCode = 1; } finally { await b.close(); own.close?.(); }
