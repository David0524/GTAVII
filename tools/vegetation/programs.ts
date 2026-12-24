/** Programs a page links, grouped by shader text with numbers and names blanked: groups > 1 are variants that could merge.
 *   npx tsx tools/vegetation/programs.ts "veglab.html?species=all&quality=ultra" [--diff] [--wait 9000] */
import { chromium } from 'playwright';
const url = process.argv[2], wait = Number(process.argv[process.argv.indexOf('--wait') + 1] || 9000) || 9000, showDiff = process.argv.includes('--diff');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype as any, src = new Map(), at = new Map(), out: any[] = ((window as any).__PG = []);
  const s = G.shaderSource, a = G.attachShader, l = G.linkProgram; G.shaderSource = function (h: any, t: string) { src.set(h, t); return s.call(this, h, t); };
  G.attachShader = function (g: any, h: any) { at.set(g, [...(at.get(g) ?? []), src.get(h)]); return a.call(this, g, h); }; G.linkProgram = function (g: any) { out.push(at.get(g)); return l.call(this, g); }; });
await p.goto(`http://localhost:${process.env.PORT ?? 5179}/${url}${url.includes('?') ? '&' : '?'}webgl=1`, { timeout: 300_000 });
await p.waitForFunction(() => (window as any).__veg?.ready || (window as any).__T74, null, { timeout: 600_000 }); await p.waitForTimeout(wait);
const wi = process.argv.indexOf('--walk'); // --walk "x,y,z,yaw,pitch;...": programs linked on arrival at each stop
if (wi > 0) { let last = await p.evaluate(() => (window as any).__PG.length); console.log('start', last);
  for (const c of process.argv[wi + 1].split(';')) { await p.evaluate(`window.__T74.setCamera(${c})`); await p.waitForTimeout(wait / 2); const n = await p.evaluate(() => (window as any).__PG.length); console.log('at', c, '+', n - last); last = n; } }
const P: string[][] = await p.evaluate(() => (window as any).__PG), G = new Map<string, string[][]>();
const norm = (t: string) => t.replace(/\d+(\.\d+)?/g, '#');
for (const x of P) { const k = norm(x.join('\n')); G.set(k, [...(G.get(k) ?? []), x]); }
console.log('linked', P.length, 'distinct shapes', G.size);
for (const [, v] of [...G].sort((x, y) => y[1].length - x[1].length)) { const t = v[0].join('\n');
  console.log(`x${v.length}  ${t.length} chars  samplers ${(t.match(/uniform highp sampler/g) ?? []).length}  varyings ${(v[0][1]?.match(/^\s*(flat |smooth )?in /gm) ?? []).length}  ${/discard/.test(t) ? 'alpha' : ''} ${/shadow/i.test(t) ? 'shadows' : ''}  in: ${[...new Set([...v[0][0].matchAll(/^\s*in \S+ (\w+);/gm)].map((m) => m[1]))].join(',')}`);
  if (showDiff && v.length > 1) { const A = v[0].join('\n').split('\n'), B = v[1].join('\n').split('\n'); let k = 0; for (let i = 0; i < A.length && k < 5; i++) if (A[i] !== B[i]) { console.log('    -', A[i].trim().slice(0, 170)); console.log('    +', B[i]?.trim().slice(0, 170)); k++; } } }
await b.close();
