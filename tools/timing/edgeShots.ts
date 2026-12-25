// one picture at each edge spot, Low, noon: are the new streets in view?
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dist, out] = process.argv.slice(2), srv = http.createServer((q, r) => { const p0 = path.join(dist, decodeURIComponent(new URL(q.url!, 'http://x').pathname)), p = p0.endsWith('/') ? p0 + 'index.html' : p0; if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404).end(); return; } const t: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' }; r.writeHead(200, { 'content-type': t[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise<void>((r) => srv.listen(0, r)); const base = `http://localhost:${(srv.address() as any).port}`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 960, height: 540 } }); pg.setDefaultTimeout(300_000);
const { loadTerrain, heightAt } = await import('../../src/shared/terrain'); await loadTerrain(`${base}/data/terrain.bin`);
const V: [string, number, number, number][] = [['west', -1270, -31, 90], ['east', 215, -31, -90], ['south', -334, 90, 180], ['north', -607, -1670, 0]];
await pg.goto(`${base}/?webgl=1&quality=low&fresh=1&title=0&hud=0&minimap=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&timescale=0&time=13:00&cam=-1270,${heightAt(-1270, -31) + 1.85},-31,90,2`);
await pg.waitForFunction('window.__T74 && __T74.drawnFrames > 0');
for (const [n, x, z, y] of V) { await pg.evaluate(([x, h, z, y]) => (globalThis as any).__T74.setCamera(x, h, z, y, 2), [x, heightAt(x, z) + 1.85, z, y]); await pg.waitForTimeout(500); await pg.evaluate('Promise.race([__T74.whenIdle(), new Promise((r) => setTimeout(r, 60000))])'); await pg.waitForTimeout(3000); await pg.screenshot({ path: `${out}/edge-${n}.png` }); console.log(n, 'ok'); }
await b.close(); process.exit(0);
