/** Lab pictures, one sheet:  npx tsx tools/streets/lab-shot.ts <out.jpg> '<json: [{at,to,sun,k,wet,shade,fov}]>' [size]   (views.ts names work as "view") */
import { chromium } from 'playwright'; import { createServer } from 'vite'; import path from 'node:path';
import { VIEWS } from './views';
const [out, spec, size = '960x540'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), looks = JSON.parse(spec) as { view?: string; at?: number[]; to?: number[] }[];
const srv = await createServer({ root: path.resolve(import.meta.dirname, '../..'), logLevel: 'error', server: { port: 0, hmr: false, watch: null } }); await srv.listen(); const base = `http://localhost:${(srv.httpServer!.address() as { port: number }).port}`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const t0 = Date.now(); p.on('pageerror', (e) => console.log('PAGEERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error' || /TSL|shader/i.test(m.text())) console.log(m.text().slice(0, 700)); });
  await p.addInitScript('globalThis.__name = (f) => f;'); await p.goto(`${base}/tools/streets/lab.html?w=${w}&h=${h}`); await p.waitForFunction('window.lab', undefined, { timeout: 60_000 });
  let stood = false; const rows = looks.find((l) => (l as { row?: string[] }).row) as { row: string[]; from: number[] } | undefined;
  if (rows) { await p.evaluate(([a, t, o]) => (window as never as { lab: { look(a: unknown, t: unknown, o: unknown): Promise<number> } }).lab.look(a, t, o), [rows.from, [rows.from[0], 0, rows.from[2] - 1], {}] as const); await p.evaluate(([f, r]) => (window as never as { lab: { row(x: number, z: number, k: string[]): Promise<void> } }).lab.row(f[0], f[2], r), [rows.from, rows.row] as [number[], string[]]); }
  for (const [i, l] of looks.entries()) { const v = l.view ? VIEWS[l.view] : { at: l.at!, to: l.to! }; if ((l as { stand?: number }).stand !== undefined && !stood) { stood = true; await p.evaluate(([x, , z]) => (window as never as { lab: { stand(x: number, z: number): Promise<void> } }).lab.stand(x, z), v.at); } const n = await p.evaluate(([a, t, o]) => (window as never as { lab: { look(a: unknown, t: unknown, o: unknown): Promise<number> } }).lab.look(a, t, o), [v.at, v.to, l] as const); await p.screenshot({ path: out.replace('.jpg', `_${i}.jpg`), type: 'jpeg', quality: 90 }); console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s look ${i} tris ${n}`); }
} catch (e) { console.log('FAILED', (e as Error).message.slice(0, 500)); } finally { await b.close(); await srv.close(); }
process.exit();
