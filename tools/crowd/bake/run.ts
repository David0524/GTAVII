/** Crowd identity bake: npx tsx tools/crowd/bake/run.ts --out <dir> --n 4 [--from 0] [--preview 4,10,20,40] */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { hash2 } from '../../../src/characters/util/rng';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(import.meta.dirname, '../../..'), out = path.resolve(arg('out', 'bake')); fs.mkdirSync(out, { recursive: true });
/** never in the pool: people oversight or a check rejected (reads young: the first two; hair swept over one eye, not 1974: the rest) */
const EXCLUDE = new Set([1736347352, 1212455623, 3155682075, 1970335296, 2860465387,
  // front and side check, 2026-12-23: not clearly adult at a glance
  866882170, /* 36, but a short dotted dress, white socks and a ponytail: a girl in the street */ 3191247479, 2142367040, 1829462396]);
/** adults only, with a margin (oversight 2026-12-23): nobody generated younger than this is baked or packed */
const MIN_AGE = 25;
const ARCH = ['npc.commuter', 'npc.shopper', 'npc.loiterer', 'npc.gc_commuter'];
/** --pool <dir>: also the files the game loads (src/characters/crowd/bakedPool.ts). --pack: writes pool.json over what --out and --pool hold */
const pool = arg('pool', ''); if (pool) fs.mkdirSync(pool, { recursive: true });
if (args.includes('--pack')) {
  const people = fs.readdirSync(out).filter((f) => /^\d+\.json$/.test(f)).map((f) => { const i = parseInt(f), r = JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')); return { i, seed: r.seed, archetype: r.archetype, headId: r.headId, verts: r.low.verts, tris: r.low.tris, sex: r.sex, age: r.age }; }).filter((p) => !EXCLUDE.has(p.seed) && p.age >= MIN_AGE).sort((a, b) => a.i - b.i);
  fs.writeFileSync(path.join(pool, 'pool.json'), JSON.stringify({ w: 512, h: 384, people })); console.log('pool', people.length); process.exit(0);
}
async function main() {
  const port = 7000 + Math.floor(Math.random() * 900), sv = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  process.on('exit', () => { try { process.kill(-sv.pid!); } catch { /* gone */ } });
  await new Promise<void>((r) => sv.stdout!.on('data', (d) => /Local/.test(String(d)) && r()));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('con', m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${port}/tools/crowd/bake/index.html?${arg('q', '')}`); await p.waitForFunction(() => (window as any).ready, null, { timeout: 60000 });
  // --skip: people already in --out stay as they are (a stopped run goes on)
  for (let i = +arg('from', '0'); i < +arg('from', '0') + +arg('n', '4'); i++) {
    const seed = hash2(i * 7 + 1, 0xc0ffee); if (args.includes('--skip') && fs.existsSync(path.join(out, `${i}.json`))) continue; if (EXCLUDE.has(seed) || generateAppearance(seed).age < MIN_AGE) { console.log(i, 'excluded'); continue; }
    const r = await p.evaluate(([s, a, d]) => (window as any).bake(s, a, d), [seed, ARCH[i % 4], arg('preview', '').split(',').filter(Boolean).map(Number)] as const) as any;
    if (pool) { fs.writeFileSync(path.join(pool, `${i}.bin`), Buffer.from(r.game.bin, 'base64')); fs.writeFileSync(path.join(pool, `${i}.webp`), Buffer.from(r.game.rgb, 'base64')); fs.writeFileSync(path.join(pool, `${i}_m.webp`), Buffer.from(r.game.mask, 'base64')); }
    delete r.game;
    fs.writeFileSync(path.join(out, `${i}.png`), Buffer.from(r.png, 'base64')); r.shots.forEach((q: string, k: number) => fs.writeFileSync(path.join(out, `${i}_s${k}.png`), Buffer.from(q, 'base64'))); (r.heads as string[]).forEach((q, k) => fs.writeFileSync(path.join(out, `${i}_h${k}.png`), Buffer.from(q, 'base64'))); delete r.heads; fs.writeFileSync(path.join(out, `${i}_mask.png`), Buffer.from(r.mask, 'base64')); delete r.mask; delete r.png; delete r.shots; fs.writeFileSync(path.join(out, `${i}.idx.json`), JSON.stringify({ idx: r.idx })); delete r.idx;
    fs.writeFileSync(path.join(out, `${i}.json`), JSON.stringify(r)); console.log(i, JSON.stringify(r));
  }
  await b.close(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
