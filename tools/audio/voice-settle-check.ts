/**
 * Every voice play() settles (oversight P0, 2026-12-09: on engine e5684d87 a pending dialogue promise froze a mission).
 * Headless Chromium, a real AudioContext, the real AudioSystem and voice banks; one fresh page per case. Network faults
 * are injected with Playwright routes. Pass: each dialogue.play() settles within its line's length (or reading time)
 * + 2.5 s, and cut/dispose within 0.5 s; preloadDialogue settles within 11 s even with a dead network.
 *  1 ended normally           2 line not rendered (placeholder)   3 bank file 404        4 bank file corrupt (decode fails)
 *  5 bank fetch never answers 6 context suspended                 7 no frame updates     8 cutDialogue() mid-line
 *  9 dispose() mid-line (8b/9b: 3 s in, while the line is speaking)       10 script fetch never answers        11 preloadDialogue with a dead bank fetch
 * 12 inner thought (12b suspended)  13 a "voiced": false script (narrative's phone calls): subtitle for its reading time, no voice
 *    at all, not even the placeholder (13b cut mid-line, 13c context suspended)
 *   npx tsx tools/audio/voice-settle-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Route } from 'playwright';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
type Fault = 'none' | '404' | 'corrupt' | 'hang';
async function main() {
  const server = await createServer({ server: { port: 5221, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (name: string, o: { bank?: Fault; script?: Fault; suspend?: boolean; noUpdates?: boolean; action?: 'cut' | 'dispose' | 'preload'; at?: number; inner?: boolean; unvoiced?: boolean; line?: [string, string] }, limit: (lineS: number) => number) => {
    const page = await br.newPage(); const held: Route[] = [];
    const fault = (f: Fault | undefined) => async (route: Route) => { if (f === '404') return route.fulfill({ status: 404, body: '' }); if (f === 'corrupt') return route.fulfill({ status: 200, contentType: 'audio/webm', body: Buffer.alloc(20000, 7) }); if (f === 'hang') { held.push(route); return; } return route.continue(); };
    await page.route(/\/audio\/voice\/.*\.(webm|m4a)$/, fault(o.bank)); await page.route(/\/content\/dialogue\/.*\.json$/, fault(o.script));
    await page.goto('http://127.0.0.1:5221/?audio=offline');
    const res = await page.evaluate(async ([oo, line]) => {
      const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
      const ctx = new AudioContext(); await ctx.resume().catch(() => {});
      const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady();
      const streets = await fetch('/data/streets.json').then((r) => r.json()); await sys.load({ streets });
      const listener = { position: [0, 1.7, 0], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] };
      let iv: any = null; if (!(oo as any).noUpdates) iv = setInterval(() => sys.update(0.016, listener), 16);
      if ((oo as any).suspend) await ctx.suspend();
      const t0 = performance.now(); let lineS = 0; const ends: any[] = [];
      sys.dialogue.on('subtitle', (e: any) => { lineS = e.duration; }); sys.dialogue.on('subtitleEnd', (e: any) => ends.push(e));
      if ((oo as any).inner) sys.dialogue.registerScript({ id: 'dlg.settle_inner', lines: [{ id: 'l1', speaker: 'char.teddy_arce', emotion: 'inner', text: 'Three locks inside the bedroom door. Not to keep people out.' }] });
      if ((oo as any).unvoiced) sys.dialogue.registerScript({ id: 'dlg.settle_call', voiced: false, lines: [{ id: 'l1', speaker: 'char.mayhew', text: 'Arce. Pier Seventeen, the fish shed. Bring your notebook and nobody else.' }] });
      let p: Promise<unknown>;
      if ((oo as any).action === 'preload') p = sys.preloadDialogue([(line as any)[0]]);
      else p = sys.dialogue.play((line as any)[0], (line as any)[1]);
      const at = (oo as any).at ?? 0.3; if ((oo as any).action === 'cut') setTimeout(() => sys.cutDialogue(), at * 1000);
      if ((oo as any).action === 'dispose') setTimeout(() => sys.dispose(), at * 1000);
      const settled = await Promise.race([p.then(() => 'settled', () => 'rejected'), new Promise((r) => setTimeout(() => r('PENDING'), 40000))]);
      const dt = (performance.now() - t0) / 1000; if (iv) clearInterval(iv);
      return { settled, dt, lineS, ends, stats: sys.stats?.dialogue?.settledBy ?? {}, rendered: sys.stats?.dialogue?.rendered ?? 0, placeholder: sys.stats?.dialogue?.placeholder ?? 0, subOnly: sys.stats?.dialogue?.subtitleOnly ?? 0 };
    }, [o, o.line ?? ['dlg.m01_prow', 'l1']] as const);
    const lim = o.action === 'cut' || o.action === 'dispose' ? (o.at ?? 0.3) + 0.5 : limit(res.lineS);
    const ok = res.settled !== 'PENDING' && res.dt <= lim && (!o.unvoiced || (!res.rendered && !res.placeholder && res.subOnly === 1 && (o.action || o.suspend || res.dt >= res.lineS - 0.1)));
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(34)} ${String(res.settled).padEnd(8)} in ${res.dt.toFixed(2)} s (limit ${lim.toFixed(1)}; line ${res.lineS.toFixed(1)} s; ${res.rendered ? 'rendered' : res.placeholder ? 'placeholder' : res.subOnly ? 'subtitle only' : '-'}; settled by ${JSON.stringify(res.stats)}${res.ends.some((e: any) => e.cut) ? '; subtitle cut' : ''})`);
    if (!ok) fail(`${name}: ${res.settled} after ${res.dt.toFixed(1)} s`);
    for (const r of held) await r.abort().catch(() => {}); await page.close();
  };
  const L = (s: number) => s + 2.5;
  console.log('voice play() settles');
  await run('1 ended normally', {}, L);
  await run('2 line not rendered', { line: ['dlg.settle_test', 'l1'] }, (s) => 6 + s + 2.5); // script 404 -> "[missing line]" placeholder
  await run('3 bank file 404', { bank: '404' }, (s) => 2 + s + 2.5);
  await run('4 bank file corrupt', { bank: 'corrupt' }, (s) => 2 + s + 2.5);
  await run('5 bank fetch never answers', { bank: 'hang' }, (s) => 2 + s + 2.5);
  await run('6 context suspended', { suspend: true }, (s) => 2 + s + 2.5);
  await run('7 no frame updates', { noUpdates: true }, (s) => 2 + s + 2.5);
  await run('8 cutDialogue() mid-line', { action: 'cut' }, L);
  await run('9 dispose() mid-line', { action: 'dispose' }, L);
  await run('8b cutDialogue() while speaking', { action: 'cut', at: 3 }, L);
  await run('9b dispose() while speaking', { action: 'dispose', at: 3 }, L);
  await run('12 inner thought (dry, unpositioned)', { inner: true, line: ['dlg.settle_inner', 'l1'] }, L);
  await run('12b inner thought, context suspended', { inner: true, suspend: true, line: ['dlg.settle_inner', 'l1'] }, (s) => s + 2.5);
  await run('13 voiced: false (subtitle only)', { unvoiced: true, line: ['dlg.settle_call', 'l1'] }, (s) => s + 0.5);
  await run('13b voiced: false, cut mid-line', { unvoiced: true, action: 'cut', line: ['dlg.settle_call', 'l1'] }, L);
  await run('13c voiced: false, context suspended', { unvoiced: true, suspend: true, line: ['dlg.settle_call', 'l1'] }, (s) => s + 0.5);
  await run('10 script fetch never answers', { script: 'hang' }, (s) => 6 + s + 2.5);
  await run('11 preloadDialogue, dead bank', { bank: 'hang', action: 'preload' }, () => 6 + 11);
  await br.close(); await server.close(); console.log(fails ? `voice settle check FAILED (${fails})` : 'voice settle check passed'); process.exit(fails ? 1 : 0);
}
void main();
