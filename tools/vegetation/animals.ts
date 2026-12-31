/**
 * Animals where they live (vegetation stream): lets the city run, finds the nearest of each kind, and photographs it from its sunny side.
 *   npx tsx tools/vegetation/animals.ts <out> <port> "<name>|x,z|HH:MM|species[|meters away]" ...
 * The sim and the park's animals are held still for the picture. x,z: where the player's eye waits (the sim fills the streets round it). Says where each was, its state, and when none came within the wait.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const d0 = (s: string) => +s;
const [out, port, ...shots] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
const [x0, z0] = shots[0].split('|')[1].split(',');
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&quality=high&look=hdr&weather=clear&clouds=clear&time=${shots[0].split('|')[2]}&cam=${x0},3,${z0},0,-10`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 }); await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return f && f.complete && window.__T74.sim?.wildlife; })()`, null, { polling: 1000 });
for (const s of shots) {
  const [name, at, time, species, away = '1.6'] = s.split('|'), [x, z] = at.split(',').map(Number);
  await p.evaluate(`(() => { const T = window.__T74; delete T.sim.update; delete window.__parkLife.update; T.worldClock.minutes = ${+time.split(':')[0] * 60 + +time.split(':')[1]}; T.setCamera(${x}, 3, ${z}, 0, -10); })()`);
  // rats and cats live at certain heaps of trash: wait at the nearest. Then let the streets live ahead, faster than this machine draws them
  const spot = species === 'rat' || species === 'cat' ? await p.evaluate(`(() => { const W = window.__T74.sim.wild, L = W.spots.filter((q) => !W.isPigeon(q.kind)).sort((a, b) => Math.hypot(a.x - ${x}, a.z - ${z}) - Math.hypot(b.x - ${x}, b.z - ${z})); return L.length ? [L[0].x, L[0].z] : null; })()`) as number[] | null : null;
  const [fx, fz] = spot ?? [x, z]; if (spot) await p.evaluate(`window.__T74.setCamera(${fx}, 3, ${fz + 14}, 0, -10)`); await p.waitForTimeout(8000);
  for (let k = 0; k < 40; k++) { await p.evaluate(`(() => { const T = window.__T74; for (let i = 0; i < 90; i++) T.sim.update(1 / 30, { x: ${fx}, y: 1.7, z: ${fz} }); })()`); const n = await p.evaluate(`window.__T74.sim.wildlife.filter((a) => a.species === '${species}' && (a.species !== 'dog' || a.leashedTo !== undefined) && Math.hypot(a.x - ${fx}, a.z - ${fz}) < 45).length`) as number; if (n && k > 2) break; }
  const look = `(() => { const T = window.__T74, L = [...T.sim.wildlife, ...(window.__parkLife ? [...window.__parkLife.squirrels, ...window.__parkLife.sparrows] : [])].filter((a) => a.species === '${species}' && a.state !== 'fly' && a.state !== 'flee' && !a.climb && (a.species !== 'dog' || a.leashedTo !== undefined)).sort((a, b) => Math.hypot(a.x - ${fx}, a.z - ${fz}) - Math.hypot(b.x - ${fx}, b.z - ${fz})); const a = L[0]; return a && Math.hypot(a.x - ${fx}, a.z - ${fz}) < 70 ? { x: a.x, y: a.y, z: a.z, yaw: a.yaw, state: a.state, speed: a.speed, leashedTo: a.leashedTo, n: L.length } : null; })()`;
  let a: { x: number; y: number; z: number; yaw: number; state: string } | null = null; for (let i = 0; i < 6 && !a; i++) { await p.waitForTimeout(3000); a = await p.evaluate(look) as typeof a; }
  if (!a) { console.log(name, `no ${species} within 70 m in some minutes`); continue; }
  await p.waitForTimeout(4000); await p.evaluate('(() => { window.__T74.sim.update = () => undefined; window.__parkLife.update = () => undefined; })()'); await p.waitForTimeout(1500); a = (await p.evaluate(look) as typeof a) ?? a;
  // three-quarter view from ahead, low
  const d = +away, w = await p.evaluate(`(() => { const S = window.__T74.sim, O = S.peds.filter((q) => q.alive !== false && Math.hypot(q.x - ${a.x}, q.z - ${a.z}) < 9); let best = 0, room = -1;
    for (const off of [0.9, -0.9, 1.4, -1.4, 0.4, -0.4, 2, -2]) { const w = ${a.yaw} + off, r = O.reduce((m, q) => { let n = 9; for (let t = 0.3; t <= 1.15; t += 0.1) n = Math.min(n, Math.hypot(${a.x} - Math.sin(w) * ${d0(away)} * t - q.x, ${a.z} - Math.cos(w) * ${d0(away)} * t - q.z)); return Math.min(m, n); }, 0.9); if (r > room + 0.01) { room = r; best = w; } } return best; })()`) as number, cx = a.x - Math.sin(w) * d, cz = a.z - Math.cos(w) * d, cy = a.y + 0.22 * d + 0.1, yaw = Math.atan2(cx - a.x, cz - a.z) * 180 / Math.PI, pitch = Math.atan2(a.y + 0.08 * d - cy, d) * 180 / Math.PI;
  await p.evaluate(`window.__T74.setCamera(${cx}, ${cy}, ${cz}, ${yaw}, ${pitch})`); await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(120_000)]);
  await p.evaluate('(() => { const g = window.__T74.gi; if (g) g.slices = 999; })()'); await p.waitForTimeout(12_000); await p.evaluate('(() => { const g = window.__T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await p.waitForTimeout(5000);
  await p.screenshot({ path: `${out}/${name}.png`, timeout: 300_000 }); console.log(name, JSON.stringify(a), `cam ${[cx, cy, cz, yaw, pitch].map((v) => v.toFixed(2)).join(',')}`);
}
await b.close();
