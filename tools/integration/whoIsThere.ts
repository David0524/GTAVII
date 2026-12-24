/**
 * Who stands near a point, and are they drawn? For shades and shadows without a person.
 *   npx tsx tools/integration/whoIsThere.ts --dist=<dist> --cam=x,y,z,yaw,pitch --at=x,z [--r=3] [--time=13:00] [--q=extra&params]
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a)!; return [m[1], m[2] || '1']; })), DIST = path.resolve(opt.dist);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(DIST, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as { port: number }).port}`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 320, height: 180 } }); page.setDefaultTimeout(600_000);
await page.addInitScript('globalThis.__name = (f) => f;');
await page.goto(`${base}/?webgl=1&quality=high&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=${opt.time ?? '13:00'}&weather=clear&cam=${opt.cam}${opt.q ? '&' + opt.q : ''}`);
await page.waitForFunction('window.__T74 && window.__T74.drawnFrames > 0'); await page.evaluate('Promise.race([__T74.whenIdle(), new Promise((r) => setTimeout(r, 240000))])'); await page.waitForTimeout(20_000);
const [x, z] = opt.at.split(',').map(Number), R = Number(opt.r ?? 3);
console.log(JSON.stringify(await page.evaluate(({ x, z, R }) => {
  const T = (window as any).__T74, near = (p: any) => p && Math.hypot(p.x - x, p.z - z) < R, pick = (p: any) => ({ id: p.id, at: [+p.x.toFixed(2), +p.z.toFixed(2)], pose: p.pose, alive: p.alive, state: p.state ?? p.mode, in: !!p.inVehicle, archetype: p.archetype });
  const drawn: string[] = []; T.scene.traverse((o: any) => { if (/^character:/.test(o.name)) { const w = o.getWorldPosition(new o.position.constructor()); if (near(w)) drawn.push(`${o.name} visible ${o.visible}`); } });
  const C = T.contact, shades: number[][] = []; const m = C?.mesh; if (m) { const a = m.instanceMatrix?.array; if (a) for (let i = 0; i < m.count; i++) if (Math.hypot(a[i * 16 + 12] - x, a[i * 16 + 14] - z) < R) shades.push([+a[i * 16 + 12].toFixed(2), +a[i * 16 + 14].toFixed(2)]); }
  return { peds: T.sim.peds.filter(near).map(pick), occupants: (T.sim.occupants ?? []).filter(near).map(pick), drawnBodies: drawn, staged: (C?.staged ?? []).filter(near).length, shades, shadeAttributes: m ? Object.keys(m.geometry.attributes) : null, player: T.player?.pos && [+T.player.pos.x.toFixed(2), +T.player.pos.z.toFixed(2)], mode: T.frameState?.mode };
}, { x, z, R }), null, 1));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 10_000))]); process.exit(0);
