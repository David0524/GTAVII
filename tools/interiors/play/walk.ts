/** Walks in and out of street doors in the running game, with the keys: from three meters before the door to three meters behind it and back.
 *   npx tsx tools/interiors/play/walk.ts <out dir> [--gpu] <unit id> [unit id ...]      (--gpu: WebGPU instead of WebGL2) */
import { chromium } from 'playwright'; import fs from 'node:fs'; import { withServer } from '../../ui/shots';
import { decodeIndex } from '../../../src/interiors/indexFormat';
const [out, ...rest] = process.argv.slice(2).filter((a, i, l) => a !== '--port' && l[i - 1] !== '--port'), gpu = rest.includes('--gpu'), ids = rest.filter((a) => a !== '--gpu'); fs.mkdirSync(out, { recursive: true });
const units = new Map(decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings.flatMap((b) => b.units).map((u) => [u.id, u]));
await withServer(async (base) => {
  const b = await chromium.launch({ args: gpu ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await p.goto(`${base}/?title=0&quality=low${gpu ? '' : '&webgl=1'}&time=12:30&story=0`); await p.waitForFunction('window.__T74?.interiors?.index && window.__T74.player?.active', null, { timeout: 600_000, polling: 500 });
  console.log('renderer', await p.evaluate(`__T74.renderer?.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2'`));
  const pos = () => p.evaluate('[__T74.player.pos.x, __T74.player.pos.y, __T74.player.pos.z]') as Promise<number[]>;
  for (const id of ids) { const u = units.get(id); if (!u) { console.log(id, 'no such room'); continue; }
    const at = (t: number, d: number) => [u.ox + u.ux * t + u.nx * d, u.oz + u.uz * t + u.nz * d], depth = (q: number[]) => (q[0] - u.ox) * u.nx + (q[2] - u.oz) * u.nz, side = (q: number[]) => (q[0] - u.ox) * u.ux + (q[2] - u.oz) * u.uz - u.door.t, [sx, sz] = at(u.door.t, -3), h0 = Math.atan2(-u.nx, -u.nz);
    const put = () => p.evaluate(`(() => { __T74.player.teleport(${sx}, ${u.y + 0.3}, ${sz}, ${h0}); __T74.orbit.snap(__T74.player.pos, ${h0}); })()`); await put(); await p.waitForTimeout(8000); await put();
    const live = await p.waitForFunction(`[...__T74.interiors.live?.keys?.() ?? []].includes('${id}') && __T74.interiors.stats.pending === 0`, null, { timeout: 300_000, polling: 1000 }).then(() => true, () => false); await p.waitForTimeout(5000);
    /** hold W, looking the way h, until past `to` (meters behind the front), or stuck for eight looks */
    const go = async (h: number, done: (d: number) => boolean) => { let last = [1e9, 0, 0], still = 0, q = await pos(); for (let k = 0; k < 90 && !done(depth(q)); k++) { await p.evaluate(`__T74.orbit.snap(__T74.player.pos, ${h})`); if (!k) await p.keyboard.down('KeyW'); await p.waitForTimeout(500); q = await pos(); still = Math.hypot(q[0] - last[0], q[2] - last[2]) < 0.03 ? still + 1 : 0; last = q; if (still > 8) break; } await p.keyboard.up('KeyW'); return q; };
    const goal = Math.max(2.2, u.door.recess + 1.6), a = await go(h0, (d) => d > goal), okIn = depth(a) > goal - 0.3; await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${id.replace('interior.', '')}_in.png` });
    const z = okIn ? await go(h0 + Math.PI, (d) => d < -1.8) : a, okOut = okIn && depth(z) < -1.5; if (okIn) await p.screenshot({ path: `${out}/${id.replace('interior.', '')}_out.png` });
    console.log(`${id}: ${live ? '' : 'NOT LOADED, '}in ${okIn ? 'yes' : 'NO'} (${depth(a).toFixed(1)} m behind the front, ${side(a).toFixed(1)} beside the door, y ${(a[1] - u.y).toFixed(2)}), out ${okOut ? 'yes' : 'NO'} (${depth(z).toFixed(1)}, y ${(z[1] - u.y).toFixed(2)})`); }
  await b.close(); });
