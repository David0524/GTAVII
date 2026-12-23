/**
 * Dogs on the leash (sim's dog walkers), through the real AudioSystem and a stand-in sim with wildlife views:
 *  A. The CC0 recordings load (group 'dogs': rec.dog.bark x5, rec.dog.tags x2) when a dog comes within 80 m.
 *  B. 60 s with a dog walking 6 m off, one at 30 m and one at 100 m: tags only from the walking dog within 12 m
 *     (~one per 0.6-1.2 s); guessed barks sparse (<= one per 8 s overall).
 *  C. The sim's `dogBark` replaces the guess: each event barks (2 s apart at least); indoors nothing plays.
 *   npx tsx tools/audio/dog-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function main() {
  const server = await createServer({ server: { port: 5247, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const page = await br.newPage();
  await page.addInitScript('window.__name = (f) => f'); await page.goto('http://127.0.0.1:5247/?audio=offline');
  const r = await page.evaluate(async () => {
    const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
    const ctx = new AudioContext(); await ctx.resume().catch(() => {});
    const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady();
    const streets = await fetch('/data/streets.json').then((x) => x.json()); await sys.load({ streets });
    const subs = new Map<string, ((e: any) => void)[]>(); const wildlife: any[] = [];
    const sim = { vehicles: [], peds: [], wildlife, on: (t: string, cb: (e: any) => void) => { if (!subs.has(t)) subs.set(t, []); subs.get(t)!.push(cb); } };
    const emit = (t: string, e: any) => { for (const cb of subs.get(t) ?? []) cb(e); };
    sys.bindSim(sim); sys.setClock(18 * 60, '1974-06-21');
    const L = { position: [40, 1.7, -120], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] }; sys.prewarm(L);
    let ang = 0; const iv = setInterval(() => { const d = wildlife[0]; if (d) { ang += 1.2 * 0.016 / 6; d.x = 40 + 6 * Math.cos(ang); d.z = -120 + 6 * Math.sin(ang); } sys.update(0.016, L); }, 16); /* the close dog walks a 6 m circle round you */ const wait = (s: number) => new Promise((res) => setTimeout(res, s * 1000));
    wildlife.push({ id: 11, species: 'dog', x: 46, y: 0, z: -120, speed: 1.2, leashedTo: 5 }, { id: 12, species: 'dog', x: 70, y: 0, z: -120, speed: 1.2, leashedTo: 6 }, { id: 13, species: 'dog', x: 140, y: 0, z: -120, speed: 1.2, leashedTo: 7 }, { id: 20, species: 'pigeon', x: 41, y: 0, z: -120, speed: 0 });
    await wait(6); const bank = sys.debug.bank; const loaded = { bark: bank.buffersOf('rec.dog.bark').length, tags: bank.buffersOf('rec.dog.tags').length };
    const s0 = { ...sys.stats.dogs }; await wait(54); const s1 = { ...sys.stats.dogs };
    // C: the sim's barks
    emit('dogBark', { id: 12, x: 70, z: -120 }); await wait(0.5); emit('dogBark', { id: 12, x: 70, z: -120 }); await wait(2.5); emit('dogBark', { id: 11, x: 46, z: -120 }); await wait(0.5);
    const s2 = { ...sys.stats.dogs };
    sys.setInterior('bar', { blend: 1 }); await wait(0.5); const s3a = { ...sys.stats.dogs }; emit('dogBark', { id: 11, x: 46, z: -120 }); await wait(3); const s3 = { ...sys.stats.dogs };
    clearInterval(iv);
    return { loaded, s0, s1, s2, s3a, s3, failures: sys.stats.bank.failures };
  });
  const jing = r.s1.jingles - r.s0.jingles, barks = r.s1.barks - r.s0.barks;
  console.log(`A. loaded: ${r.loaded.bark} bark variants, ${r.loaded.tags} tag variants; bank failures ${JSON.stringify(r.failures).slice(0, 120)}`);
  if (r.loaded.bark !== 5 || r.loaded.tags !== 2) fail('the dog recordings did not load');
  console.log(`B. 54 s, dogs in range ${r.s1.dogs} (of 3; the 100 m one beyond 80 m): ${jing} tag jingles, ${barks} guessed barks`);
  if (r.s1.dogs !== 2) fail(`dogs in range ${r.s1.dogs}`); if (!(jing >= 25 && jing <= 95)) fail(`jingles ${jing} (want 25-95 from one walking dog)`); if (barks > 54 / 8 + 1) fail(`${barks} barks in 54 s (cap one per 8 s)`);
  console.log(`C. sim dogBark x3 (two 0.5 s apart): ${r.s2.simBarks} received, ${r.s2.barks - r.s1.barks} barked; indoors: ${r.s3.barks - r.s3a.barks} barked`);
  if (r.s2.simBarks !== 3 || r.s2.barks - r.s1.barks !== 2) fail('sim barks not voiced as expected (2 of 3: the second within 2 s)'); if (r.s3.barks !== r.s3a.barks) fail('a bark indoors');
  await br.close(); await server.close(); console.log(fails ? `dog check FAILED (${fails})` : 'dog check passed'); process.exit(fails ? 1 : 0);
}
void main();
