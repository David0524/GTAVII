/**
 * Overheard speech never talks over mission dialogue (narrative 649c5a2c, priority "ambient"), checked in headless
 * Chromium with a real AudioContext and the real AudioSystem:
 *  A. Hold: an overheard exchange triggered while a scene line plays doesn't start until the scene line has ended.
 *  B. Duck: a scene line starting while an overheard line speaks within half its radius ducks it (-12 dB); it finishes.
 *  C. Cut: the same, the listener further than half the radius away: the overheard line is cut (subtitle ends "…").
 *   npx tsx tools/audio/overhear-tier-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function main() {
  const server = await createServer({ server: { port: 5223, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (mode: 'hold' | 'duck' | 'cut' | 'silent') => {
    const page = await br.newPage(); await page.addInitScript(() => { (globalThis as any).__name = (f: unknown) => f; }); await page.goto('http://127.0.0.1:5223/?audio=offline');
    const r = await page.evaluate(async (m) => {
      const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
      const ctx = new AudioContext(); await ctx.resume().catch(() => {});
      const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady(); await sys.load({ streets: await fetch('/data/streets.json').then((x) => x.json()) });
      const listener = { position: [0, 1.7, 0], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] }; const iv = setInterval(() => sys.update(0.016, listener), 16);
      sys.dialogue.registerScript({ id: 'dlg.tier_scene', lines: [{ id: 'l1', speaker: 'char.teddy_arce', emotion: 'dry', text: "I kept quiet and lost a badge. You talked and kept yours. So. It's a job." }] });
      sys.dialogue.registerScript({ id: 'dlg.tier_amb', channel: 'ambient', lines: [{ id: 'l1', speaker: 'npc.commuter', emotion: 'tired', text: m === 'silent' ? 'A line nobody ever recorded, long enough to still be up when the scene begins to talk over it.' : "Last train's at one-ten. I always catch the one-twelve. There is no one-twelve." }, { id: 'l2', speaker: 'npc.commuter', emotion: 'wry', text: "Running already? It's not even Friday. Pace yourself." }] });
      const ev: any[] = []; const t0 = performance.now(); const t = () => (performance.now() - t0) / 1000;
      sys.dialogue.on('subtitle', (e: any) => ev.push({ k: 'start', ch: e.channel, id: e.id, t: t() })); sys.dialogue.on('subtitleEnd', (e: any) => ev.push({ k: 'end', id: e.id, cut: e.cut, text: e.text, t: t() }));
      const at = m === 'cut' ? [7, 1.6, 0] : [1.5, 1.6, 0]; let sceneEnd = 0;
      if (m === 'hold') { const p = sys.dialogue.play('dlg.tier_scene', 'l1'); await new Promise((res) => setTimeout(res, 200)); sys.dialogue.overhear({ script: 'dlg.tier_amb', at, radius: 10 }); await p; sceneEnd = t(); await new Promise((res) => setTimeout(res, 4000)); }
      else { sys.dialogue.overhear({ script: 'dlg.tier_amb', at, radius: 10 }); await new Promise((res) => { const w = setInterval(() => { if (ev.some((e) => e.k === 'start' && e.ch === 'ambient')) { clearInterval(w); res(null); } }, 50); setTimeout(res, 8000); }); await new Promise((res) => setTimeout(res, 600)); await sys.dialogue.play('dlg.tier_scene', 'l1'); sceneEnd = t(); await new Promise((res) => { const w = setInterval(() => { if (ev.some((e) => e.k === 'end' && /tier_amb/.test(e.id))) { clearInterval(w); res(null); } }, 50); setTimeout(res, 12000); }); }
      clearInterval(iv); return { ev, sceneEnd, stats: sys.stats.dialogue };
    }, mode);
    await page.close(); return r;
  };
  console.log('A. hold'); { const r = await run('hold'); const first = r.ev.find((e: any) => e.k === 'start' && e.ch === 'ambient'); console.log(`  scene ended ${r.sceneEnd.toFixed(2)} s; first overheard line started ${first ? first.t.toFixed(2) : 'never'} s; held ${r.stats.overheardHeld} ticks`); if (!first || first.t < r.sceneEnd - 0.05) fail('overheard line started during the scene line'); }
  console.log('B. duck (within half the radius)'); { const r = await run('duck'); const amb = r.ev.filter((e: any) => e.k === 'end' && /tier_amb/.test(e.id)); console.log(`  ducked ${r.stats.overheardDucked}, cut ${r.stats.overheardCut}; overheard line ends: ${JSON.stringify(amb.map((e: any) => ({ cut: e.cut })))}`); if (r.stats.overheardDucked < 1) fail('not ducked'); if (!amb.length) fail('the ducked line never finished'); if (amb.some((e: any) => e.cut)) fail('cut instead of ducked'); }
  console.log('C. cut (beyond half the radius)'); { const r = await run('cut'); const amb = r.ev.filter((e: any) => e.k === 'end' && /tier_amb/.test(e.id)); console.log(`  ducked ${r.stats.overheardDucked}, cut ${r.stats.overheardCut}; first overheard end: ${JSON.stringify(amb[0] ?? null)}`); if (!amb[0]?.cut || !/…$/.test(amb[0]?.text ?? '')) fail('not cut with an ellipsis'); }
  console.log('D. a line without its clip (subtitle alone) gives way too'); { const r = await run('silent'); const amb = r.ev.filter((e: any) => e.k === 'end' && /tier_amb/.test(e.id)); console.log(`  first overheard end: ${JSON.stringify(amb[0] ?? null)}`); if (!amb[0]?.cut) fail('a silent overheard subtitle stayed up under the scene'); }
  await br.close(); await server.close(); console.log(fails ? `overhear tier check FAILED (${fails})` : 'overhear tier check passed'); process.exit(fails ? 1 : 0);
}
void main();
