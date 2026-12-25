/** Faces of made-up passers-by from the front, as a tier's near ring draws them: npx tsx tools/crowd/bake/faces.ts --out sheet.png --quality low --seeds 1,2,3 (or --women 40 | --men 40: the first that many the street accepts) */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { adultSeed, readsYoung } from '../../../src/characters/body/adult';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { hash2 } from '../../../src/characters/util/rng';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const n = +arg('women', arg('men', '40')), men = args.includes('--men'), max = +arg('age', '62'), style = arg('style', '');
const seeds = arg('seeds', '') ? arg('seeds', '').split(',').map(Number) : (() => { const o: number[] = []; for (let v = 0; o.length < n && v < 20000; v++) { const s = adultSeed(hash2(v * 131, 0xc0ffee)), a = generateAppearance(s); if ((a.sex >= 0.5) === men && a.age < max && !readsYoung(a) && (!style || style.split(',').includes(a.hair.style)) && !o.includes(s)) o.push(s); } return o; })();
const port = 7300 + Math.floor(Math.random() * 600), sv = spawn('npx', ['vite', '--port', String(port), '--strictPort'], { stdio: 'pipe', detached: true });
process.on('exit', () => { try { process.kill(-sv.pid!, 'SIGKILL'); } catch { /* gone */ } }); await new Promise<void>((r) => sv.stdout!.on('data', (d) => /Local/.test(String(d)) && r()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
await p.goto(`http://localhost:${port}/tools/crowd/bake/index.html?quality=${arg('quality', 'low')}&${arg('q', '')}`); await p.waitForFunction(() => (window as any).ready, null, { timeout: 120000 });
const cuts = arg('cuts', '').split(','); // --cuts a,b: everyone in each of these
const cells: string[] = []; for (const s of seeds) for (const cut of cuts) { const r = await p.evaluate(([q, c]) => (window as any).portrait(q, 'npc.shopper', c || undefined), [s, cut] as const) as any, a = generateAppearance(s), m = a.body.macro as { weight?: number }; cells.push(`<div style="width:384px;font:13px sans-serif;color:#fff"><img width=384 src="data:image/png;base64,${r.png}"><br>${s} ${Math.round(r.age)} ${r.H.toFixed(2)} w${(m.weight ?? 0.5).toFixed(2)} ${r.hair}</div>`); }
const q = await b.newPage({ viewport: { width: 1560, height: 800 } }); await q.setContent(`<body style="background:#222;margin:4px;display:flex;flex-wrap:wrap;gap:4px">${cells.join('')}</body>`); fs.writeFileSync(arg('out', 'faces.png'), await q.screenshot({ fullPage: true })); await b.close(); process.exit(0);
