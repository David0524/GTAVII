/**
 * Which pipelines does the game make on WebGPU? One start, New game, some seconds of play; every shader text and setting goes to a file.
 *   npx tsx tools/load/pipelines.ts --dist=dist --out=a.json [--quality=high] [--seconds=20] [--compare=b.json]
 * --into=<build>: the list goes into that build, data/pipelines/<quality>.json.gz, for src/engine/firstStart.ts (recorded with ?prepare=0).
 * --twice: times of a first start with that list and of the next one, same player, beside one without.
 * --shots=<path>: a picture every 6 s until the menu.
 * --qs=: more for the page's address, as in &quality.
 * --compare: how many of these another run has word for word (only those can be prepared at first start and found again).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright';
import { startServer } from './server';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
export interface Pipe { label: string; t: number; /** when it was ready (those made alongside) */ done?: number; layout: unknown; vertex?: { text: number }; fragment?: { text: number }; compute?: { text: number } }
export interface Record_ { pipes: Pipe[]; texts: string[]; /** by material id (the number at the end of a label): its name and what wears it */ who?: Record<string, string>; /** materials worn by meshes that take shadows and by some that do not: compiled twice */ mixed?: string[]; marks?: [string, number][] }
/** a pipeline by what it is, its shader by its words */
export const keyOf = (p: Pipe, texts: string[]) => { const { label, t, done, ...rest } = p; void label; void t; void done; return crypto.createHash('sha1').update(JSON.stringify(rest, (k, v) => (k === 'text' && typeof v === 'number' ? texts[v] : v))).digest('hex'); };
/** each pipeline once, its texts renumbered: what the game reads */
export function listOf(r: Record_) {
  const texts: string[] = [], at = new Map<number, number>(), seen = new Set<string>(), pipes: Omit<Pipe, 'label' | 't'>[] = [];
  for (const p of r.pipes) { const k = keyOf(p, r.texts); if (seen.has(k)) continue; seen.add(k); const { label, t, done, ...rest } = structuredClone(p); void label; void t; void done;
    for (const s of ['vertex', 'fragment', 'compute'] as const) { const q = rest[s]; if (!q) continue; let n = at.get(q.text); if (n === undefined) { at.set(q.text, n = texts.length); texts.push(r.texts[q.text]); } q.text = n; } pipes.push(rest); }
  return { id: crypto.createHash('sha1').update([...seen].sort().join()).digest('hex').slice(0, 12), texts, pipes };
}
async function main() {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'pipes-'));
  const srv = await startServer(path.resolve(arg('dist', 'dist')), { mbit: 0, rttMs: 0 }); // one address for all runs: what the player's browser keeps hangs on it
  const run = async (qs: string, prof: string) => {
    const b = await chromium.launchPersistentContext(prof, { viewport: { width: 640, height: 360 }, args: [`--ignore-certificate-errors-spki-list=${srv.spki}`, '--autoplay-policy=no-user-gesture-required', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage(); p.setDefaultTimeout(900_000); await p.addInitScript('globalThis.__name = (f) => f;');
    await p.addInitScript({ path: path.join(import.meta.dirname, 'wgpuProbe.js') }); await p.addInitScript({ path: path.join(import.meta.dirname, 'pipelinesProbe.js') });
    await p.addInitScript(() => { const P = (globalThis as any).GPURenderPassEncoder?.prototype; if (P) for (const m of ['draw', 'drawIndexed']) P[m] = () => {}; });
    await p.goto(`${srv.url}?quality=${arg('quality', 'high')}&seed=1974&autoq=0&adaptive=0${qs}`, { waitUntil: 'commit' });
    const has = (k: string) => p.evaluate((n) => !!(window as any).__T74?.load?.marks?.some(([m]: [string]) => m === n), k);
    let shot = 0; while (!(await has('title-ready'))) { await p.waitForTimeout(250); if (arg('shots', '') && ++shot % 24 === 0) await p.screenshot({ path: `${arg('shots', '')}-${shot / 24}.png` }).catch(() => undefined); }
    await p.waitForTimeout(+arg('menu', '0') * 1000);
    await p.getByRole('button', { name: /^New game/ }).first().click();
    while (!(await has('playable'))) { if (await has('cutscene')) { await p.keyboard.down('Enter'); await p.waitForTimeout(3000); await p.keyboard.up('Enter'); } await p.waitForTimeout(300); }
    await p.waitForTimeout(+arg('seconds', '20') * 1000);
    const r = await p.evaluate(() => { const W = (window as any).__pipes; const who: Record<string, string> = {}, T0 = (window as any).__T74; T0.scene.traverse((o: any) => { for (const m of [o.material].flat()) if (m && !who[m.id]) { const n: string[] = []; for (let q = o; q && n.length < 4; q = q.parent) if (q.name) n.push(q.name); who[m.id] = `${m.name || m.type} on ${n.join(' < ') || '?'}`; } });
      const wear = new Map<number, Map<string, string>>(); T0.scene.traverse((o: any) => { if (o.isMesh) for (const m of [o.material].flat()) { if (!m?.lights) continue; if (!wear.has(m.id)) wear.set(m.id, new Map()); const k = o.receiveShadow ? 'takes shadows' : 'takes none'; if (!wear.get(m.id)!.has(k)) wear.get(m.id)!.set(k, `${o.name || '?'} < ${o.parent?.name || '?'}`); } });
      const mixed = [...wear].filter(([, k]) => k.size > 1).map(([id, k]) => `${who[id]}: ${[...k].map(([a, b]) => `${a}: ${b}`).join('; ')}`);
      return { who, mixed, marks: T0.load.marks, pipes: W.list, texts: [...W.texts.keys()], drew: String((window as any).__T74.backend), ...((m: [string, number][], f) => { const at = (k: string) => m.find(([n]) => n === k)?.[1] ?? NaN; return { menu: at('title-ready') / 1000, play: (at('playable') - at('new-game')) / 1000, prepared: f ? `${f.done} of ${f.all}${f.first ? ', first start' : ''}` : '-' }; })((window as any).__T74.load.marks, (window as any).__T74.firstStart) }; }) as Record_ & { drew: string; menu: number; play: number; prepared: string }; await b.close();
    return r;
  };
  const say = (n: string, r: Awaited<ReturnType<typeof run>>) => console.log(`${n}: menu after ${r.menu.toFixed(1)} s, click to play ${r.play.toFixed(1)} s, prepared ${r.prepared}`);
  if (process.argv.includes('--twice')) { const w = await run('&prepare=0', prof); say('without', w); if (arg('out', '')) fs.writeFileSync(arg('out', ''), JSON.stringify(w)); fs.rmSync(prof, { recursive: true, force: true }); say('first start', await run('', prof)); say('next start', await run('', prof)); srv.stop(); process.exit(0); }
  const r = await run(`&prepare=0${arg('qs', '')}`, prof); fs.rmSync(prof, { recursive: true, force: true }); srv.stop(); say('recorded', r);
  if (!/webgpu/i.test(r.drew)) { console.log('FAIL drawn with', r.drew); process.exit(2); }
  if (arg('into', '')) { const l = listOf(r), d = path.join(arg('into', ''), 'data/pipelines'); fs.mkdirSync(d, { recursive: true }); const z = zlib.gzipSync(JSON.stringify(l), { level: 9 }); fs.writeFileSync(path.join(d, `${arg('quality', 'high')}.json.gz`), z); console.log(`list ${l.id}: ${l.pipes.length} pipelines, ${(z.length / 1e6).toFixed(1)} MB`); }
  if (arg('out', '')) fs.writeFileSync(arg('out', ''), JSON.stringify(r));
  const keys = new Set(r.pipes.map((q) => keyOf(q, r.texts))); console.log(`${r.pipes.length} pipelines made, ${keys.size} different; ${r.texts.length} shader texts, ${(r.texts.reduce((s, t) => s + t.length, 0) / 1e6).toFixed(1)} MB`);
  for (const m of r.mixed ?? []) console.log('twice, with and without shadows:', m.slice(0, 260));
  if (arg('compare', '')) { const o = JSON.parse(fs.readFileSync(arg('compare', ''), 'utf8')) as Record_, k2 = new Set(o.pipes.map((q) => keyOf(q, o.texts))), t2 = new Set(o.texts); console.log(`the other run has ${[...keys].filter((k) => k2.has(k)).length} of these ${keys.size} pipelines, ${r.texts.filter((t) => t2.has(t)).length} of ${r.texts.length} texts, word for word`); }
}
if (import.meta.url.endsWith(path.basename(process.argv[1] ?? ''))) void main();
