import { chromium } from 'playwright'; import fs from 'node:fs'; import { withServer } from '../../ui/shots';
import { decodeIndex } from '../../../src/interiors/indexFormat'; import { buildInterior } from '../../../src/interiors/build';
const [id, out, want] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined), b0 = idx.buildings.find((b) => b.units.some((u) => u.id === id))!, u = b0.units.find((q) => q.id === id)!;
void buildInterior;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`${base}/?title=0&quality=low&webgl=1&time=11:00&story=0`); await p.waitForFunction('window.__T74?.interiors?.index && window.__T74.player?.active', null, { timeout: 400_000, polling: 500 });
  const at = (t: number, d: number) => [u.ox + u.ux * t + u.nx * d, u.oz + u.uz * t + u.nz * d], [sx, sz] = at(u.door.t, -3), h0 = Math.atan2(-u.nx, -u.nz);
  const tp = () => p.evaluate(`(() => { __T74.player.teleport(${sx}, ${u.y + 0.1}, ${sz}, ${h0}); __T74.orbit.snap(__T74.player.pos, ${h0}); })()`); await tp(); await p.waitForTimeout(9000); await tp();
  await p.waitForFunction(`[...__T74.interiors.live?.keys?.() ?? []].includes('${id}')`, null, { timeout: 200_000, polling: 1000 }); await p.waitForTimeout(6000);
  const mk = (await p.evaluate(`JSON.stringify(__T74.interiors.markers('${id}').filter((m) => m.type === 'shop' || m.type === 'service'))`)) as string; console.log('counter', mk); const m = JSON.parse(mk)[0];
  const pos = () => p.evaluate('[__T74.player.pos.x, __T74.player.pos.z, __T74.player.pos.y]') as Promise<number[]>;
  const go = async (x: number, z: number, near: number) => { let last = 1e9, still = 0; for (let k = 0; k < 60; k++) { const [px, pz] = await pos(), d = Math.hypot(x - px, z - pz); if (d < near) { await p.keyboard.up('KeyW'); return d; } if (Math.abs(last - d) < 0.03) still++; else still = 0; last = d; if (still > 10) break; const h = Math.atan2(-(x - px), -(z - pz)); await p.evaluate(`__T74.orbit.yaw = ${h}`); await p.keyboard.down('KeyW'); await p.waitForTimeout(450); } await p.keyboard.up('KeyW'); return last; };
  const [ix, iz] = at(u.door.t, 1.4); console.log('through the door:', (await go(ix, iz, 0.5)).toFixed(2)); console.log('to the counter:', (await go(m.x, m.z, 1.2)).toFixed(2), await pos()); await p.waitForTimeout(3000);
  await p.screenshot({ path: `${out}/1_counter.png` }); const money = () => p.evaluate('JSON.stringify((() => { const G = __T74.gameplay ?? __T74.gp ?? __T74.G; const g = G?.g ?? G; const l = g?.leads?.active ?? g?.party?.active ?? __T74.party?.active; return { money: l?.money, inv: l?.inventory }; })())'); console.log('before', await money(), 'debug', await p.evaluate('Object.keys(__T74).join(" ")'));
  console.log('prompt', await p.evaluate(`document.body.innerText.slice(0, 400).replace(/\\n+/g, ' | ')`));
  await p.keyboard.press('KeyE'); await p.waitForTimeout(4000); await p.screenshot({ path: `${out}/2_shop.png` });
  const cards = await p.evaluate(`[...document.querySelectorAll('.sh-card')].map((c) => c.innerText.replace(/\\n+/g, ' '))`) as string[]; console.log('goods', cards);
  const i = cards.findIndex((c) => new RegExp(want, 'i').test(c)); if (i >= 0) { await p.locator('.sh-card').nth(i).click(); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/3_bought.png` }); console.log('after click', await p.evaluate(`document.body.innerText.slice(0, 700).replace(/\\n+/g, ' | ')`)); }
  console.log('after', await money()); await b.close(); });
