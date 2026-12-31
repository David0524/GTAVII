/**
 * Animals where they live (vegetation stream): lets the city run, finds the nearest of each kind, and photographs it from its sunny side.
 *   npx tsx tools/vegetation/animals.ts <out> <port> "<name>|x,z|HH:MM|species[|meters away]" ...
 * x,z: where the player's eye waits (the sim fills the streets round it). Says where each was, its state, and when none came within the wait.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const [out, port, ...shots] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900_000);
p.on('pageerror', (e) => console.log('pageerror', e.message));
const [x0, z0] = shots[0].split('|')[1].split(',');
await p.goto(`http://localhost:${port}/?webgl=1&seed=1974&fresh=1&title=0&camfree=1&hud=0&minimap=0&autoq=0&adaptive=0&quality=high&look=hdr&weather=clear&clouds=clear&time=${shots[0].split('|')[2]}&cam=${x0},3,${z0},0,-10`, { timeout: 300_000 });
await p.waitForFunction('window.__T74 && window.__T74.whenIdle', null, { polling: 1000 }); await p.addStyleTag({ content: 'body > *:not(#app) { visibility: hidden !important; }' });
await p.waitForFunction(`(() => { let f = null; window.__T74.scene.traverse((o) => { if (o.userData?.field) f = o.userData.field; }); return f && f.complete && window.__T74.sim?.wildlife; })()`, null, { polling: 1000 });
for (const s of shots) {
  const [name, at, time, species, away = '1.6'] = s.split('|'), [x, z] = at.split(',').map(Number);
  await p.evaluate(`(() => { const T = window.__T74; T.freeze(false); T.worldClock.minutes = ${+time.split(':')[0] * 60 + +time.split(':')[1]}; T.setCamera(${x}, 3, ${z}, 0, -10); })()`);
  const look = `(() => { const T = window.__T74, L = [...T.sim.wildlife, ...(window.__parkLife ? [...window.__parkLife.squirrels, ...window.__parkLife.sparrows] : [])].filter((a) => a.species === '${species}' && a.state !== 'fly' && !a.climb).sort((a, b) => Math.hypot(a.x - ${x}, a.z - ${z}) - Math.hypot(b.x - ${x}, b.z - ${z})); const a = L[0]; return a && Math.hypot(a.x - ${x}, a.z - ${z}) < 70 ? { x: a.x, y: a.y, z: a.z, yaw: a.yaw, state: a.state, speed: a.speed, leashedTo: a.leashedTo, n: L.length } : null; })()`;
  let a: { x: number; y: number; z: number; yaw: number; state: string } | null = null; for (let i = 0; i < 40 && !a; i++) { await p.waitForTimeout(3000); a = await p.evaluate(look) as typeof a; }
  if (!a) { console.log(name, `no ${species} within 70 m in 2 minutes`); continue; }
  await p.waitForTimeout(4000); await p.evaluate('window.__T74.freeze(true)'); await p.waitForTimeout(1500); a = (await p.evaluate(look) as typeof a) ?? a;
  // three-quarter view from ahead, low
  const d = +away, w = a.yaw + 0.9, cx = a.x - Math.sin(w) * d, cz = a.z - Math.cos(w) * d, cy = a.y + 0.22 * d + 0.1, yaw = Math.atan2(cx - a.x, cz - a.z) * 180 / Math.PI, pitch = Math.atan2(a.y + 0.08 * d - cy, d) * 180 / Math.PI;
  await p.evaluate(`window.__T74.setCamera(${cx}, ${cy}, ${cz}, ${yaw}, ${pitch})`); await Promise.race([p.evaluate('window.__T74.whenIdle()'), p.waitForTimeout(120_000)]);
  await p.evaluate('(() => { const g = window.__T74.gi; if (g) g.slices = 999; })()'); await p.waitForTimeout(12_000); await p.evaluate('(() => { const g = window.__T74.gi; if (g && g.evWant !== undefined) g.ev = g.evWant; })()'); await p.waitForTimeout(5000);
  await p.screenshot({ path: `${out}/${name}.png`, timeout: 300_000 }); console.log(name, JSON.stringify(a), `cam ${[cx, cy, cz, yaw, pitch].map((v) => v.toFixed(2)).join(',')}`);
}
await b.close();
