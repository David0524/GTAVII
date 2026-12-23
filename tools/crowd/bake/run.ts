/** Crowd identity bake: npx tsx tools/crowd/bake/run.ts --out <dir> --n 4 [--from 0] [--preview 4,10,20,40] */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { hash2 } from '../../../src/characters/util/rng';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(import.meta.dirname, '../../..'), out = path.resolve(arg('out', 'bake')); fs.mkdirSync(out, { recursive: true });
/** never in the pool: people oversight or a check rejected (reads young) */
const EXCLUDE = new Set([1736347352]);
const ARCH = ['npc.commuter', 'npc.shopper', 'npc.loiterer', 'npc.gc_commuter'];
async function main() {
  const port = 7000 + Math.floor(Math.random() * 900), sv = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  process.on('exit', () => { try { process.kill(-sv.pid!); } catch { /* gone */ } });
  await new Promise<void>((r) => sv.stdout!.on('data', (d) => /Local/.test(String(d)) && r()));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('con', m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${port}/tools/crowd/bake/index.html?${arg('q', '')}`); await p.waitForFunction(() => (window as any).ready, null, { timeout: 60000 });
  for (let i = +arg('from', '0'); i < +arg('from', '0') + +arg('n', '4'); i++) {
    const seed = hash2(i * 7 + 1, 0xc0ffee); if (EXCLUDE.has(seed)) { console.log(i, 'excluded'); continue; }
    const r = await p.evaluate(([s, a, d]) => (window as any).bake(s, a, d), [seed, ARCH[i % 4], arg('preview', '').split(',').filter(Boolean).map(Number)] as const) as any;
    fs.writeFileSync(path.join(out, `${i}.png`), Buffer.from(r.png, 'base64')); r.shots.forEach((q: string, k: number) => fs.writeFileSync(path.join(out, `${i}_s${k}.png`), Buffer.from(q, 'base64'))); (r.heads as string[]).forEach((q, k) => fs.writeFileSync(path.join(out, `${i}_h${k}.png`), Buffer.from(q, 'base64'))); delete r.heads; fs.writeFileSync(path.join(out, `${i}_mask.png`), Buffer.from(r.mask, 'base64')); delete r.mask; delete r.png; delete r.shots; fs.writeFileSync(path.join(out, `${i}.idx.json`), JSON.stringify({ idx: r.idx })); delete r.idx;
    fs.writeFileSync(path.join(out, `${i}.json`), JSON.stringify(r)); console.log(i, JSON.stringify(r));
  }
  await b.close(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
