/** What a cutscene needs to know about a room, from the running game: its door, slots, markers and cells in world
 *  coordinates, and the first thing the camera ray meets round a point.  npx tsx tools/ui/probeRoom.ts interior.shamrock_rail */
import { chromium } from 'playwright'; import { withServer } from './shots';
const id = process.argv[2];
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  await p.goto(`${base}/?title=0&quality=low&webgl=1`); await p.waitForFunction('window.__T74?.interiors && window.__T74.ui?.cinema', null, { timeout: 300_000, polling: 500 });
  await p.evaluate(`(async () => { const I = __T74.interiors, B = await I.ensure('${id}'); window.__B = B; const s = I.slots('${id}')[0]; __T74.player.teleport(s.x, s.y + 0.6, s.z, 0); })()`); await p.waitForTimeout(12000);
  console.log(await p.evaluate(`(() => { const I = __T74.interiors, f = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)); const out = [];
    for (const s of I.slots('${id}')) out.push('slot ' + f({ role: s.role, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pose: s.pose, seat: s.seat })); for (const m of I.markers('${id}')) out.push('marker ' + f({ kind: m.kind, label: m.label, x: m.x, y: m.y, z: m.z }));
    try { out.push('entrance ' + f(I.entrance('${id}'))); } catch (e) { out.push(String(e)); } const h = __T74.ui.cinema.host, P = __T74.player.pos; out.push('player ' + f(P));
    for (let a = 0; a < 8; a++) { const d = [Math.cos(a * Math.PI / 4), 0, Math.sin(a * Math.PI / 4)]; out.push('ray ' + f({ d, hit: h.cameraRay([P.x, P.y + 1.4, P.z], d, 25) })); } return out.join('\\n'); })()`)); await b.close();
});
