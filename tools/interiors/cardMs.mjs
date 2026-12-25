/** Frame time the shops' cards take on Low while streets of shops load: painted on the page, then in the worker. node tools/interiors/cardMs.mjs <built game> */
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dist = process.argv[2]; const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const f = path.join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname)), g = f.endsWith('/') ? f + 'index.html' : f; if (!fs.existsSync(g) || fs.statSync(g).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(g)] ?? 'application/octet-stream' }); fs.createReadStream(g).pipe(r); }); await new Promise((r) => srv.listen(0, r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const w of ['0', '1']) { const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', (e) => console.log('[pageerror]', e.message)); p.on('console', (m) => { if (/card worker/.test(m.text())) console.log(m.text()); });
  // three shopping streets, each from a fresh start; the profile runs from the first frame until the shops stand
  const P = { nodes: [], samples: [], timeDeltas: [] }; let base = 0; const stats = [];
  for (const [x, z] of [[-60, -40], [-20, 10], [-160, -60]]) {
    await p.goto(`http://localhost:${srv.address().port}/?webgl=1&quality=low&at=${x},${z},0&time=13:00&timescale=0&title=0&hud=0&adaptive=0&autoq=0&cardworker=${w}`); await p.waitForFunction(() => window.__T74, null, { timeout: 120000 });
    const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
    await p.evaluate(() => window.__T74.whenIdle()); await p.waitForTimeout(8000); const { profile: q } = await c.send('Profiler.stop');
    for (const n of q.nodes) P.nodes.push({ ...n, id: n.id + base, children: n.children?.map((k) => k + base) }); P.samples.push(...q.samples.map((k) => k + base)); P.timeDeltas.push(...q.timeDeltas); base += 1e6;
    stats.push(await p.evaluate(() => { let n = 0; window.__T74.scene.traverse((o) => { if (o.name === 'art_cards') n++; }); return n; }));
  }
  const by = new Map(P.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of P.nodes) for (const k of n.children ?? []) par.set(k, n.id);
  let step = 0, sync = 0, all = 0; P.samples.forEach((id, i) => { const dt = P.timeDeltas[i] / 1000; all += dt; let q = id, s = '', guard = 0; while (q && guard++ < 200) { const f = by.get(q).callFrame.functionName; if (f === 'stepCards') s = 'step'; q = par.get(q); } if (s) step += dt; });
  console.log(w === '1' ? 'worker' : 'page  ', 'stepCards ms', step.toFixed(0), 'of', (all / 1000).toFixed(0), 's', 'card meshes', stats.join(' ')); await p.close(); }
await b.close(); srv.close();
