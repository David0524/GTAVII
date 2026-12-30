/**
 * Which pipelines does the game make on WebGPU? One start, New game, some seconds of play; every shader text and setting goes to a file.
 *   npx tsx tools/load/pipelines.ts --dist=dist --out=a.json [--quality=high] [--seconds=20] [--compare=b.json]
 * --compare: how many of these another run has word for word (only those can be prepared at first start and found again).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
export interface Pipe { label: string; t: number; layout: unknown; vertex?: { text: number }; fragment?: { text: number }; compute?: { text: number } }
export interface Record_ { pipes: Pipe[]; texts: string[] }
/** a pipeline by what it is, its shader by its words */
export const keyOf = (p: Pipe, texts: string[]) => { const { label, t, ...rest } = p; void label; void t; return crypto.createHash('sha1').update(JSON.stringify(rest, (k, v) => (k === 'text' && typeof v === 'number' ? texts[v] : v))).digest('hex'); };
async function main() {
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 0, rttMs: 0 });
  const b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
  await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); await p.addInitScript({ path: path.join(import.meta.dirname, 'pipelinesProbe.js') });
  await p.addInitScript(() => { const P = (globalThis as any).GPURenderPassEncoder?.prototype; if (P) for (const m of ['draw', 'drawIndexed']) P[m] = () => {}; });
  await p.goto(`${srv.url}?quality=${arg('quality', 'high')}&seed=1974&autoq=0&adaptive=0`, { waitUntil: 'commit' });
  const has = (k: string) => p.evaluate((n) => !!(window as any).__T74?.load?.marks?.some(([m]: [string]) => m === n), k);
  while (!(await has('title-ready'))) await p.waitForTimeout(250);
  await p.getByRole('button', { name: /^New game/ }).first().click();
  while (!(await has('playable'))) { if (await has('cutscene')) { await p.keyboard.down('Enter'); await p.waitForTimeout(3000); await p.keyboard.up('Enter'); } await p.waitForTimeout(300); }
  await p.waitForTimeout(+arg('seconds', '20') * 1000);
  const r = await p.evaluate(() => { const W = (window as any).__pipes; return { pipes: W.list, texts: [...W.texts.keys()], drew: String((window as any).__T74.backend) }; }) as Record_ & { drew: string }; await b.close(); srv.stop();
  if (!/webgpu/i.test(r.drew)) { console.log('FAIL drawn with', r.drew); process.exit(2); }
  if (arg('out', '')) fs.writeFileSync(arg('out', ''), JSON.stringify(r));
  const keys = new Set(r.pipes.map((q) => keyOf(q, r.texts))); console.log(`${r.pipes.length} pipelines made, ${keys.size} different; ${r.texts.length} shader texts, ${(r.texts.reduce((s, t) => s + t.length, 0) / 1e6).toFixed(1)} MB`);
  if (arg('compare', '')) { const o = JSON.parse(fs.readFileSync(arg('compare', ''), 'utf8')) as Record_, k2 = new Set(o.pipes.map((q) => keyOf(q, o.texts))), t2 = new Set(o.texts); console.log(`the other run has ${[...keys].filter((k) => k2.has(k)).length} of these ${keys.size} pipelines, ${r.texts.filter((t) => t2.has(t)).length} of ${r.texts.length} texts, word for word`); }
}
if (import.meta.url.endsWith(path.basename(process.argv[1] ?? ''))) void main();
