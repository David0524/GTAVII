/** npx tsx tools/exteriors/wall/wall.ts <out folder> [distances] [mat]   (MASK=1: the panes alone, to measure them) the test wall at noon and in the evening */
import { chromium } from 'playwright'; import { createServer } from 'vite'; import fs from 'node:fs';
const out = process.argv[2], ds = (process.argv[3] ?? '40,80,150').split(','), mat = process.argv[4] ?? 'brick'; fs.mkdirSync(out, { recursive: true });
const v = await createServer({ server: { port: 8841, strictPort: true, hmr: false }, logLevel: 'error' }); await v.listen();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try { for (const eve of [0, 1]) for (const d of ds) { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(300_000); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
  await p.goto(`http://localhost:8841/tools/exteriors/wall/index.html?d=${d}&eve=${eve}&mat=${mat}${process.env.MASK ? '&mask=1' : ''}`); await p.waitForFunction('window.done'); const r = await p.evaluate('window.done'); if (r !== 'ok') console.log(d, eve, r); await p.screenshot({ path: `${out}/${mat}_${d}_${eve ? 'eve' : 'noon'}.png` }); await p.close(); } } finally { await b.close(); await v.close(); }
