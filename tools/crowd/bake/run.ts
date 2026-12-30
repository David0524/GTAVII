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
/** people with a job, each with a look of their own: --role npc.shoeshine --n 6 [--men] [--min 40] bakes candidates 1000 + 40 * job + k */
const ROLES = ['npc.shoeshine', 'npc.news_vendor', 'npc.cart_vendor', 'npc.flower_seller', 'npc.grocer', 'npc.peddler', 'npc.monte_dealer', 'npc.monte_shill', 'npc.monte_lookout', 'npc.beat_cop', 'npc.worker_handcart', 'npc.delivery_driver', 'npc.traffic_agent', 'npc.rain_pedestrian'];
const role = arg('role', ''), roleAt = 1000 + 40 * ROLES.indexOf(role), jobOf = (i: number) => (i >= 1000 && i < 2000 ? ROLES[Math.min(ROLES.length - 1, Math.floor((i - 1000) / 40))] : ARCH[i % 4]); if (role && roleAt < 1000) throw new Error(`no such job: ${role}`);
/** --pool <dir>: also the files the game loads (src/characters/crowd/bakedPool.ts). --pack: writes pool.json over what --out and --pool hold */
const pool = arg('pool', ''); if (pool) fs.mkdirSync(pool, { recursive: true });
if (args.includes('--pack')) {
  // reject.json: choose.py's list (seed -> reason). Rejected people are left out of the pool, and their files are never copied to the game
  const reject = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/crowd/bake/reject.json'), 'utf8')) as Record<string, string>;
  const all = fs.readdirSync(out).filter((f) => /^\d+\.json$/.test(f)).map((f) => { const i = parseInt(f), r = JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')); return { i, seed: r.seed, archetype: r.archetype, headId: r.headId, verts: r.low.verts, tris: r.low.tris, sex: r.sex, age: r.age, ...(r.cloth ? { cloth: 1 } : {}) }; }).filter((p) => !EXCLUDE.has(p.seed) && !reject[p.seed] && p.age >= MIN_AGE).sort((a, b) => a.i - b.i);
  // the game takes the first N (44 on High): half women as long as they last, and the scanned face used least so far next
  const people: typeof all = [], used = new Map<string, number>(); let w = 0;
  while (all.length) {
    const wantW = w < 0.5 * (people.length + 1), of = all.filter((p) => (p.sex < 0.5) === wantW), from = of.length ? of : all, n = (p: (typeof all)[0]) => (p.headId ? used.get(p.headId) ?? 0 : 0);
    const p = from.reduce((a, b) => (n(b) < n(a) ? b : a)); all.splice(all.indexOf(p), 1); people.push(p); if (p.sex < 0.5) w++; if (p.headId) used.set(p.headId, n(p) + 1);
  }
  const dest = arg('copy', ''); if (dest) { fs.mkdirSync(dest, { recursive: true }); for (const p of people) for (const f of [`${p.i}.bin`, `${p.i}.webp`, `${p.i}_m.webp`]) fs.copyFileSync(path.join(pool, f), path.join(dest, f)); }
  console.log('women in the first 44:', people.slice(0, 44).filter((p) => p.sex < 0.5).length);
  fs.writeFileSync(path.join(dest || pool, 'pool.json'), JSON.stringify({ w: 512, h: 384, people })); console.log('pool', people.length); process.exit(0);
}
// --kept: not those reject.json leaves out (same outfits, a newer source). --women: women only
const rejected = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/crowd/bake/reject.json'), 'utf8')) as Record<string, string>;
async function main() {
  const port = 7000 + Math.floor(Math.random() * 900), sv = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { cwd: ROOT, stdio: 'pipe', detached: true });
  process.on('exit', () => { try { process.kill(-sv.pid!); } catch { /* gone */ } });
  await new Promise<void>((r) => sv.stdout!.on('data', (d) => /Local/.test(String(d)) && r()));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('con', m.text().slice(0, 300)); });
  await p.goto(`http://localhost:${port}/tools/crowd/bake/index.html?${arg('q', '')}`); await p.waitForFunction(() => (window as any).ready, null, { timeout: 60000 });
  // --skip: people already in --out stay as they are (a stopped run goes on)
  // --ids 3,17,25: these people only
  const ids = arg('ids', '') ? arg('ids', '').split(',').map(Number) : Array.from({ length: +arg('n', '4') }, (_, k) => (role ? roleAt : 0) + +arg('from', '0') + k);
  // --heads file.json: { i: head or null }: who keeps the face they have (another skin tone would choose another)
  const heads = arg('heads', '') ? (JSON.parse(fs.readFileSync(arg('heads', ''), 'utf8')) as Record<string, string | null>) : {};
  for (const i of ids) {
    const seed = hash2(i * 7 + 1, 0xc0ffee); if (args.includes('--skip') && fs.existsSync(path.join(out, `${i}.json`))) continue; const who = generateAppearance(seed); if (EXCLUDE.has(seed) || who.age < MIN_AGE || (args.includes('--kept') && rejected[seed]) || (args.includes('--women') && who.sex >= 0.5) || (args.includes('--men') && who.sex < 0.5) || who.age < +arg('min', '0')) { console.log(i, 'excluded'); continue; }
    const r = await p.evaluate(([s, a, d, h]) => (window as any).bake(s, a, d, h === '' ? undefined : h), [seed, jobOf(i), arg('preview', '').split(',').filter(Boolean).map(Number), String(i) in heads ? heads[i] : ''] as const) as any;
    if (pool) { fs.writeFileSync(path.join(pool, `${i}.bin`), Buffer.from(r.game.bin, 'base64')); fs.writeFileSync(path.join(pool, `${i}.webp`), Buffer.from(r.game.rgb, 'base64')); fs.writeFileSync(path.join(pool, `${i}_m.webp`), Buffer.from(r.game.mask, 'base64')); }
    delete r.game;
    fs.writeFileSync(path.join(out, `${i}.png`), Buffer.from(r.png, 'base64')); r.shots.forEach((q: string, k: number) => fs.writeFileSync(path.join(out, `${i}_s${k}.png`), Buffer.from(q, 'base64'))); (r.heads as string[]).forEach((q, k) => fs.writeFileSync(path.join(out, `${i}_h${k}.png`), Buffer.from(q, 'base64'))); delete r.heads; fs.writeFileSync(path.join(out, `${i}_mask.png`), Buffer.from(r.mask, 'base64')); delete r.mask; delete r.png; delete r.shots; fs.writeFileSync(path.join(out, `${i}.idx.json`), JSON.stringify({ idx: r.idx })); delete r.idx;
    fs.writeFileSync(path.join(out, `${i}.json`), JSON.stringify(r)); console.log(i, JSON.stringify(r));
  }
  await b.close(); process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
