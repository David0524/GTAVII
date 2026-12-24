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
// --spot=u,v (0..1 of the picture): hide one part of the scene after another and see which one changes the brightness there
if (opt.spot) {
  const [u, v] = opt.spot.split(',').map(Number), clip = { x: Math.round(320 * u) - 8, y: Math.round(180 * v) - 4, width: 16, height: 8 };
  const frames = (n: number) => page.evaluate(async (k) => { const T = (window as any).__T74; for (let i = 0; i < k; i++) { const d = T.drawnFrames; await new Promise<void>((r) => { const t = () => (T.drawnFrames > d ? r() : requestAnimationFrame(t)); requestAnimationFrame(t); }); } }, n);
  const bright = async () => page.evaluate(async (b64) => { const b = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d')!; x.drawImage(b, 0, 0); const d = x.getImageData(0, 0, b.width, b.height).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return t / (d.length / 4); }, (await page.screenshot({ clip })).toString('base64'));
  await page.evaluate(() => { const T = (window as any).__T74, L: any[] = []; const add = (o: any, depth: number) => { L.push(o); if (depth > 0) for (const c of o.children) add(c, depth - 1); }; for (const c of T.scene.children) add(c, /^(world|interiors|streetFurniture|parks)$/.test(c.name) ? 2 : 0); (window as any).__parts = L.filter((o) => o.visible); });
  const n = await page.evaluate('__parts.length') as number, base0 = await bright(), out: [number, string][] = []; console.log(`spot brightness ${base0.toFixed(1)}, ${n} parts`);
  if (opt.pic) await page.screenshot({ path: opt.pic });
  for (let i = 0; i < n; i++) {
    const name = await page.evaluate((k) => { const o = (window as any).__parts[k]; o.__v = o.visible; o.visible = false; let q = o, t = ''; while (q && !q.isScene) { t = `${q.name || q.type}${q.userData?.chunk ? ' ' + q.userData.chunk : ''}/${t}`; q = q.parent; } return t; }, i);
    await frames(2); const b = await bright(); if (Math.abs(b - base0) > 2) out.push([b - base0, name]); await page.evaluate((k) => { const o = (window as any).__parts[k]; o.visible = o.__v; }, i);
  }
  await frames(2); console.log('changes when hidden:', JSON.stringify(out.sort((x, y) => Math.abs(y[0]) - Math.abs(x[0])).slice(0, 14).map(([d, k]) => `${d > 0 ? '+' : ''}${d.toFixed(1)} ${k}`), null, 1));
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 10_000))]); process.exit(0);
