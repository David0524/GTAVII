/**
 * A whole mission scene with its voice clips missing, broken or late: the subtitles keep their text, order and length and
 * the scene goes on. Headless Chromium, a real AudioContext in real time, the shipping voice banks; network faults are
 * injected. The scene plays the way the game does: each line starts when the one before it settles.
 *  normal   every clip there                        404      the bank isn't on the server
 *  hang     the download never answers              late     the bank arrives 7 s into the scene
 * Pass, against the normal run: every line shown, in order; each subtitle's length within 0.15 s; no line waits more than
 * 2.5 s and only one waits at all; the scene ends within 3 s of the normal one; nothing is spoken without its
 * clip (subtitle alone); in `late`, real voices are back by the end.
 *   npx tsx tools/audio/scene-fallback-check.ts [script id]
 */
import { createServer } from 'vite';
import { chromium, type Route } from 'playwright';
const SCENE = process.argv[2] ?? 'dlg.m02_notice', PORT = 5241; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
type Mode = 'normal' | '404' | 'hang' | 'late';
async function main() {
  const server = await createServer({ server: { port: PORT, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (mode: Mode) => {
    const page = await br.newPage(), held: Route[] = []; let open = mode === 'normal';
    await page.route(/\/audio\/voice\/.*\.(webm|m4a)$/, (r) => { if (open) return r.continue(); if (mode === '404') return r.fulfill({ status: 404, body: '' }); held.push(r); return undefined; });
    await page.goto(`http://127.0.0.1:${PORT}/?audio=offline`);
    await page.exposeFunction('sceneStarted', () => { if (mode === 'late') setTimeout(() => { open = true; for (const r of held) void r.continue().catch(() => {}); }, 7000); });
    const res = await page.evaluate(async ([id, normal]) => {
      const { AudioSystem } = await import(/* @vite-ignore */ '/src/audio/index.ts' as string);
      const ctx = new AudioContext(); await ctx.resume(); const sys: any = new AudioSystem({ quality: 'low', context: ctx, content: true }); await sys.whenReady();
      await sys.load({ streets: await fetch('/data/streets.json').then((r) => r.json()) });
      const L = { position: [0, 1.7, 0], forward: [0, 0, -1], up: [0, 1, 0], velocity: [0, 0, 0] }, iv = setInterval(() => { sys.update(0.016, L); if (sys.debug.vm.voices.some((v: any) => v.o.name.startsWith('dlg.'))) heard++; }, 16); let heard = 0;
      const script = await fetch(`/content/dialogue/${(id as string).replace('dlg.', '')}.json`).then((r) => r.json());
      if (normal) await sys.preloadDialogue([id]);
      const subs: { text: string; dur: number; shown: number; end: number; wait: number; real: boolean }[] = []; let asked = 0;
      sys.dialogue.on('subtitle', (e: any) => { if (e.channel !== 'ambient') subs.push({ text: e.text, dur: e.duration, shown: performance.now(), end: 0, wait: (performance.now() - asked) / 1000, real: false }); });
      sys.dialogue.on('subtitleEnd', () => { const s = subs[subs.length - 1]; if (s && !s.end) s.end = performance.now(); });
      const t0 = performance.now(); void (window as any).sceneStarted();
      for (const l of script.lines) { if (!l.text) continue; asked = performance.now(); const r0 = sys.stats.dialogue.rendered; await sys.dialogue.play(id, l.id); if (subs.length) subs[subs.length - 1].real = sys.stats.dialogue.rendered > r0; }
      clearInterval(iv); return { heard, total: (performance.now() - t0) / 1000, want: script.lines.filter((l: any) => l.text).map((l: any) => l.text as string), subs: subs.map((s) => ({ ...s, on: (s.end - s.shown) / 1000 })) };
    }, [SCENE, mode === 'normal'] as const);
    for (const r of held) await r.abort().catch(() => {}); await page.close(); return res;
  };
  console.log(`${SCENE}, line by line`);
  const N = await run('normal'); const show = (m: string, r: typeof N) => console.log(`  ${m.padEnd(7)} ${r.total.toFixed(1)} s, ${r.subs.length}/${r.want.length} subtitles, ${r.subs.filter((s) => s.real).length} real voices; on screen ${r.subs.map((s) => s.on.toFixed(1)).join(' ')} s; longest wait ${Math.max(...r.subs.map((s) => s.wait)).toFixed(2)} s`);
  show('normal', N); if (N.subs.length !== N.want.length || N.subs.some((s) => !s.real)) fail('the normal run is not all real voices');
  for (const mode of ['404', 'hang', 'late'] as const) {
    const r = await run(mode); show(mode, r);
    if (!r.subs.some((s) => s.real) && r.heard) fail(`${mode}: something was spoken without its clip`);
    if (r.subs.map((s) => s.text).join('|') !== r.want.join('|')) fail(`${mode}: subtitles missing or out of order`);
    r.subs.forEach((s, i) => { if (Math.abs(s.dur - N.subs[i].dur) > 0.15) fail(`${mode}: line ${i + 1} subtitle ${s.dur.toFixed(2)} s, normally ${N.subs[i].dur.toFixed(2)}`); if (s.on < N.subs[i].dur - 0.2) fail(`${mode}: line ${i + 1} left the screen early`); });
    if (Math.max(...r.subs.map((s) => s.wait)) > 2.5 || r.subs.filter((s) => s.wait > 0.5).length > 1) fail(`${mode}: waits ${r.subs.map((s) => s.wait.toFixed(2)).join(' ')} s`);
    if (r.total > N.total + 3) fail(`${mode}: the scene took ${(r.total - N.total).toFixed(1)} s longer`);
    if (mode === 'late' && !r.subs[r.subs.length - 1].real) fail('late: the real voices never came back');
  }
  await br.close(); await server.close(); console.log(fails ? `scene fallback check FAILED (${fails})` : 'scene fallback check passed'); process.exit(fails ? 1 : 0);
}
void main();
