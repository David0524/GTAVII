/**
 * A refused pipeline in the full game, on something that stays in view (oversight, 30 Dec): a lettered van stands before the camera; its lettering's pipeline is taken down
 * and the next one the game asks for is broken on purpose. Three pictures: whole.png, refused.png (the device has just said no), healed.png. The cure is render/asyncLinks.ts.
 *   npx tsx tools/dev/refusedInGame.ts --dist=<dist> --out=<dir> [--exe=<browser>] [--tier=high] [--name=veh-shared-signs] [--model=van_coffee]
 * PASS: refused once, built anew, and healed.png is like whole.png where the van stands.
 */
import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright'; import { startServer } from '../load/server';
const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, OUT = path.resolve(arg('out', 'perf-out/refused')), NAME = arg('name', 'veh-shared-signs'), exe = arg('exe', ''); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), say = (m: string) => console.log(`[${Math.round((Date.now() - t0) / 1000)} s] ${m}`), srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 1000, rttMs: 1 });
const b = await chromium.launch({ ...(exe ? { executablePath: path.resolve(exe) } : {}), args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, ...(exe ? ['--no-sandbox', '--disable-gpu-sandbox'] : []), '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(1_200_000);
const said: string[] = []; let onRefused = () => {}; const refused = new Promise<void>((r) => { onRefused = r; });
p.on('console', (m) => { const t = m.text(); if (/Async render pipeline creation failed/.test(t)) { said.push('device said no'); say(t.slice(0, 160)); onRefused(); } else if (/^\[asyncLinks\]/.test(t)) { said.push(t); say(t.slice(0, 220)); } });
p.on('pageerror', (e) => say('page error ' + e.message.slice(0, 200)));
await p.addInitScript('globalThis.__name = (f) => f; globalThis.__spoil = 0;'); await p.addInitScript({ path: path.resolve(import.meta.dirname, '../load/wgpuProbe.js') });
await p.addInitScript(`{ const P = GPUDevice.prototype, orig = P.createRenderPipelineAsync; P.createRenderPipelineAsync = function (d) { if (globalThis.__spoil > 0 && d.label?.includes(${JSON.stringify(NAME)})) { globalThis.__spoil--; return orig.call(this, { ...d, layout: this.createPipelineLayout({ bindGroupLayouts: [] }) }); } return orig.call(this, d); }; }`);
const shot = async (n: string) => { const s = String(await p.evaluate('__wgpu.readCanvas()')); const buf = Buffer.from(s.replace(/^data:[^,]*,/, ''), 'base64'); fs.writeFileSync(path.join(OUT, `${n}.png`), buf); say(`${n}.png ${buf.length} bytes`); };
const frames = async (n: number) => { const f = await p.evaluate('__T74.drawnFrames') as number; await p.waitForFunction(`__T74.drawnFrames >= ${f + n}`, undefined, { polling: 300 }); };
await p.goto(`${srv.url}?quality=${arg('tier', 'high')}&fresh=1&title=0&hud=0&sound=0&seed=1974&autoq=0&adaptive=0&warm=0&maxveh=0&peds=0&time=13:00&cam=${arg('cam', '-29,1.7,-42,75,-3')}`);
await p.waitForFunction('window.__T74 && __T74.drawnFrames > 3', undefined, { polling: 1000 }); say(String(await p.evaluate('__T74.backend')));
await p.evaluate((model) => { const T = (window as any).__T74, c = T.camera, d = c.getWorldDirection(c.position.clone()), x = c.position.x + d.x * 7, z = c.position.z + d.z * 7; (window as any).__van = T.createStaticCar(T.scene, model, { x, y: T.surfaceAt(x, z), z, yaw: Math.atan2(d.x, d.z) + Math.PI / 2 }, { onGround: true, quality: T.quality, merged: true, share: true }); }, arg('model', 'van_coffee'));
await p.waitForFunction('__T74.world.idle', undefined, { polling: 1000, timeout: 900_000 }).catch(() => say('world not idle, going on')); await frames(25); await shot('whole');
const n = await p.evaluate((name) => { const all = (window as any).__T74.renderer._objects._renderObjects as Set<any>, mine = [...all].filter((o) => o.material?.name === name); (window as any).__spoil = 1; for (const o of mine) o.dispose(); return mine.length; }, NAME); say(`${n} objects lose their pipeline`);
await Promise.race([refused, new Promise((r) => setTimeout(r, 600_000))]); await shot('refused');
await p.waitForFunction('false', undefined, { timeout: 1 }).catch(() => undefined);
for (let k = 0; k < 120 && !said.some((s) => /built anew|nobody draws/.test(s)); k++) await p.waitForTimeout(5000);
await frames(25); await shot('healed');
const diff = async (a: string, c: string) => p.evaluate(async ([x, y]) => { const px = async (s: string) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), k = new OffscreenCanvas(i.width, i.height).getContext('2d')!; k.drawImage(i, 0, 0); return k.getImageData(0, 0, i.width, i.height).data; }; const A = await px(x), B = await px(y); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++; return +(400 * n / A.length).toFixed(3); }, [a, c].map((f) => fs.readFileSync(path.join(OUT, `${f}.png`)).toString('base64')));
const r = { refusedDiffers: await diff('whole', 'refused'), healedDiffers: await diff('whole', 'healed'), refusals: said.filter((s) => s === 'device said no').length, anew: said.filter((s) => /built anew/.test(s)).length }; say(JSON.stringify(r) + ' (percent of the picture)');
console.log(r.refusals === 1 && r.anew === 1 && r.refusedDiffers > 3 * r.healedDiffers ? 'PASS' : 'LOOK AT THE PICTURES'); await b.close(); srv.stop(); process.exit(0);
