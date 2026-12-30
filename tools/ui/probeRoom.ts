/** What a cutscene needs to know about a room, from the running game: its door, slots, markers and cells in world
 *  coordinates, and the first thing the camera ray meets round a point.  npx tsx tools/ui/probeRoom.ts interior.shamrock_rail */
import { chromium } from 'playwright'; import { withServer } from './shots';
const id = process.argv[2];
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  await p.goto(`${base}/?title=0&quality=low&webgl=1`); await p.waitForFunction('window.__T74?.interiors && window.__T74.ui?.cinema', null, { timeout: 300_000, polling: 500 });
  await p.evaluate(`(async () => { const I = __T74.interiors, B = await I.ensure('${id}'); window.__B = B; const s = I.slots('${id}')[0]; __T74.player.teleport(s.x, s.y + 0.6, s.z, 0); })()`); await p.waitForTimeout(12000);
  console.log(await p.evaluate(`(() => { const I = __T74.interiors, f = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)); const out = [];
    for (const s of I.slots('${id}')) out.push('slot ' + f({ role: s.role, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pose: s.pose, seat: s.seat })); for (const m of I.markers('${id}')) out.push('marker ' + f({ kind: m.kind, label: m.label, x: m.x, y: m.y, z: m.z }));
    try { out.push('entrance ' + f(I.entrance('${id}'))); } catch (e) { out.push(String(e)); } const h = __T74.ui.cinema.host, P = __T74.player.pos; out.push('player ' + f(P));
    for (let a = 0; a < 8; a++) { const d = [Math.cos(a * Math.PI / 4), 0, Math.sin(a * Math.PI / 4)]; out.push('ray ' + f({ d, hit: h.cameraRay([P.x, P.y + 1.4, P.z], d, 25) })); } return out.join('\\n'); })()`)); 
  // a plan and two looks along the room, by the cutscene camera: shots/room_*.png
  const c = await p.evaluate(`(() => { const s = __T74.interiors.slots('${id}'), m = (k, f) => f(...s.map((q) => q[k])); window.__cam = __T74.ui.cinema.host.camera.acquire('cinematics'); __T74.ui.cinema.host.playerVisible?.(false); document.body.classList.add('probe'); return [(m('x', Math.min) + m('x', Math.max)) / 2, s[0].y, (m('z', Math.min) + m('z', Math.max)) / 2, m('z', Math.min), m('z', Math.max)]; })()`) as number[];
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#app):not(#game) { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  const looks: [string, number[], number[], number, number][] = [['plan', [c[0], c[1] + 14, c[2]], [c[0], c[1], c[2] + 0.01], 50, 11.9], ['up', [c[0], c[1] + 1.8, c[3] - 1], [c[0], c[1] + 1.2, c[4]], 75, 0.1], ['down', [c[0], c[1] + 1.8, c[4] + 1], [c[0], c[1] + 1.2, c[3]], 75, 0.1]];
  for (const [n, at, to, fov, near] of looks) { await p.evaluate(`(() => { const k = window.__cam; clearInterval(window.__k); window.__k = setInterval(() => { k.position.set(${at}); k.up.set(0, ${n === 'plan' ? 0 : 1}, ${n === 'plan' ? -1 : 0}); k.lookAt(${to}); k.fov = ${fov}; k.near = ${near}; k.updateProjectionMatrix(); }, 30); })()`); await p.waitForTimeout(25000); await p.screenshot({ path: `shots/room_${n}.png`, timeout: 240_000 }); }
  await b.close();
});
