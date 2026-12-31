/** Shop boards after a jump, from interiors' list, on either backend: npx tsx tools/dev/shopSigns.ts --dist=dist --out=dir [--gpu] [--exe=chrome] [--tier=high]
 *  Goes to the densest shopping streets one after the other (the second and later ones test the layers written in play) and prints the names that should be in view. */
import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright'; import { startServer } from '../load/server'; import { planStorefrontSigns } from '../../src/world/storefrontText';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, gpu = process.argv.includes('--gpu'), out = arg('out', 'shots/tmp'), dist = path.resolve(arg('dist', 'dist')), exe = arg('exe', '');
fs.mkdirSync(out, { recursive: true });
const J = (f: string) => JSON.parse(fs.readFileSync(`${dist}/data/interiors/${f}`, 'utf8')), names = new Map<string, string>(fs.existsSync(`${dist}/data/interiors/shopfronts.json`) ? J('shopfronts.json').shops.map((s: string[]) => [s[0], s[1]]) : []);
const own = new Set(planStorefrontSigns(J('index.json')).map((s) => s.text)), signs = planStorefrontSigns(J('index.json'), (u) => names.get(u));
const score = signs.map((s) => ({ s, n: signs.filter((o) => !own.has(o.text) && o.ox * s.ox + o.oz * s.oz > 0.9 && Math.hypot(o.x - s.x, o.z - s.z) < 25).length })).sort((a, b) => b.n - a.n), spots: typeof score = [];
for (const c of score) { if (spots.every((o) => Math.hypot(o.s.x - c.s.x, o.s.z - c.s.z) > 450)) spots.push(c); if (spots.length === +arg('spots', '3')) break; }
const srv = await startServer(dist, { mbit: 1000, rttMs: 1 });
const b = await chromium.launch({ ...(exe ? { executablePath: path.resolve(exe) } : {}), args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--ignore-gpu-blocklist', ...(gpu ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--no-sandbox', '--disable-gpu-sandbox'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
p.on('console', (m) => { if (/storefronts|lettering|Texture|Binding|\[Invalid|GL_INVALID/i.test(m.text())) console.log('  ', m.text().slice(0, 300)); });
const cam = (s: (typeof signs)[0]) => [s.x + s.ox * 11 + s.oz * 5, s.y - 0.6, s.z + s.oz * 11 - s.ox * 5, (Math.atan2(s.ox + s.oz * 0.4, s.oz - s.ox * 0.4) * 180) / Math.PI, 2];
await p.goto(`${srv.url}?${gpu ? '' : 'webgl=1&'}quality=${arg('tier', 'high')}&title=0&hud=0&sound=0&seed=1974&autoq=0&adaptive=0&peds=0&maxveh=0&time=13:00&cam=${cam(spots[0].s).map((v) => +v.toFixed(2)).join(',')}`);
await p.waitForFunction('window.__T74 && __T74.drawnFrames > 5 && __T74.world.idle');
for (const [i, c] of spots.entries()) {
  if (i) await p.evaluate((q) => (window as any).__T74.setCamera(...q), cam(c.s) as any);
  const f = await p.evaluate('__T74.drawnFrames') as number; await p.waitForFunction(`__T74.drawnFrames > ${f + 40} && __T74.world.idle`);
  await p.screenshot({ path: `${out}/signs${i}.png` });
  console.log(i, await p.evaluate('__T74.backend'), signs.filter((o) => Math.hypot(o.x - c.s.x, o.z - c.s.z) < 25 && o.ox * c.s.ox + o.oz * c.s.oz > 0.9).map((o) => o.text).join(' | '));
}
await b.close(); srv.stop(); process.exit(0);
