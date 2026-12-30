/** Fill the measuring server's brotli cache for a dist, so compression never runs inside a timed run. */
import { startServer } from './server';
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
const dist = path.resolve(process.argv[2] ?? 'dist'), files: string[] = [];
const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|css|json|bin|glb|html|svg|wasm|webmanifest)$/.test(p)) files.push('/' + path.relative(dist, p)); } };
walk(dist);
const s = await startServer(dist, { mbit: 0, rttMs: 0 });
const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${s.spki}`] }), p = await b.newPage();
await p.goto(s.url + 'manifest.webmanifest');
await p.evaluate(async (fs) => { for (let i = 0; i < fs.length; i += 8) await Promise.all(fs.slice(i, i + 8).map((f) => fetch(encodeURI(f)).then((r) => r.arrayBuffer()).catch(() => 0))); }, files);
console.log(`${files.length} files, ${(s.hits.reduce((a, h) => a + h.raw, 0) / 1e6).toFixed(1)} -> ${(s.hits.reduce((a, h) => a + h.wire, 0) / 1e6).toFixed(1)} MB`);
await b.close(); s.stop(); process.exit(0);
