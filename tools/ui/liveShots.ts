/** Single pictures out of a cutscene, in the running game: each shot is held until the city round it is loaded and drawn.
 *    npx tsx tools/ui/liveShots.ts m01_offer --shots s1@0.4,s6@5.5 [--pick dlg.m01_offer#c1:0] [--quality high] [--flags flag.ledger_to_prosecutor] --port 5281 --out DIR
 *  --pick: the answer to a choice; without it a shot that comes after a choice is never reached. A shot of a branch not picked is named and left out. */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const a = process.argv.slice(2), arg = (k: string, d: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, id = a[0], OUT = path.resolve(arg('--out', 'shots/live')); fs.mkdirSync(OUT, { recursive: true });
const time = (JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../content/cutscenes/${id}.json`), 'utf8')) as { time?: string }).time;
await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900_000);
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200))); p.on('console', (m) => { if (/interior build failed|\[interiors\]/.test(m.text())) console.log('ROOM', m.text().slice(0, 300)); }); await p.addInitScript('Element.prototype.requestPointerLock = async function () {}; globalThis.__name = (f) => f;');
  await p.goto(`${base}/?title=0&autoq=0&quality=${arg('--quality', 'high')}&look=hdr${time ? `&time=${time}` : ''}`);
  await p.waitForFunction(() => { const T = (window as any).__T74; return T?.ui?.cinema?.host?.actors && (T.ui.cinema.playing || T.ui.state === 'play'); }, null, { polling: 1000 }); await p.waitForTimeout(5000);
  await p.evaluate(() => { const h = (window as any).__T74.missions?.host; if (h) h.askWait = async () => false; }); // no "Wait until …?" over the pictures
  if (arg('--flags', '')) await p.evaluate((l) => { const F = (window as any).__T74.missions.host.state().flags; for (const x of l) F[x] = true; }, arg('--flags', '').split(','));
  await p.evaluate((s) => { const u = (window as any).__T74.ui; if (u.cinema.playing) u.cinema.stop(true); void u.playCutscene(s); }, id);
  await p.waitForFunction((s) => { const c = (window as any).__T74.ui.cinema; return c.playing && c.tl && c.cam && c.scene?.id === `cut.${s}` && !c.holding; }, id, { polling: 200 }); // (while it is held behind black the street is not drawn: every picture showed the first shot)
  await p.evaluate(() => { const c = (window as any).__T74.ui.cinema; (window as any).__at = 0; c.update = () => c.seek((window as any).__at); }); // the scene's clock is ours; not a pause: a paused film is not drawn again (main.ts, heldFrames)
  for (const q of arg('--pick', '').split(',').filter(Boolean)) { const i = q.lastIndexOf(':'); await p.evaluate(([r, k]) => (window as any).__T74.ui.cinema.pick(r, Number(k)), [q.slice(0, i), q.slice(i + 1)]); }
  console.log('ready', await p.evaluate(() => (window as any).__T74.ui.cinema.tl.shots.map((s: { id: string }, i: number) => `${s.id}@${(window as any).__T74.ui.cinema.tl.shotStart[i].toFixed(1)}`).join(' ')));
  for (const s of arg('--shots', '').split(',')) {
    const [shot, t] = s.split('@'), r = await p.evaluate(async ([shot, t]) => {
      const T = (window as any).__T74, C = T.ui.cinema, i = C.tl.shots.findIndex((q: { id: string }) => q.id === shot); if (i < 0) return null; const at = C.tl.shotStart[i] + Number(t), t0 = performance.now(), f0 = T.drawnFrames; let ok = 0;
      (window as any).__at = at; const until = async (f: () => boolean, ms: number) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((q) => setTimeout(q, 100)); };
      await until(() => T.drawnFrames > f0 + 2, 180_000); let last = T.drawnFrames; await until(() => { if (T.drawnFrames !== last) { last = T.drawnFrames; ok = T.world?.idle && (T.links?.pending?.() ?? 0) === 0 ? ok + 1 : 0; } return ok >= 5; }, 120_000);
      const I = T.interiors, want = C.scene?.interior ?? null, L = [...(I?.live?.values?.() ?? [])], c = C.cam.position, at0 = I?.inside?.(c.x, c.y, c.z); // the room itself: M31 on High was shot in an open lot, and nothing said so
      const room = `, rooms ${L.length} (${L.reduce((n: number, l: any) => n + l.cells.filter((q: any) => q.visible).length, 0)} cells drawn), lens in ${at0 ? `${at0.interiorId}/${at0.cell}` : 'no room'}${want ? `, ${want} ${I?.live?.has(want) ? 'there' : I?.pending?.has(want) ? 'BEING BUILT' : I?.queue?.includes(want) ? 'IN THE QUEUE' : 'MISSING'}` : ''}`;
      return `${T.drawnFrames - f0} pictures, ${T.drawnFrames <= f0 + 2 ? 'STANDS STILL, ' : ''}links ${T.links?.pending?.()}, world ${T.world?.idle}, ${ok >= 5 ? 'ok' : 'NOT IDLE'} ${Math.round((performance.now() - t0) / 1000)} s, lens ${C.cam.position.toArray().map((v: number) => v.toFixed(2)).join(',')}${room}`; }, [shot, t ?? '1']);
    if (process.argv.includes('--shade')) console.log(await p.evaluate(() => { const T = (window as any).__T74, m = T.contact.mesh, o: string[] = [], c = T.ui.cinema.cam.position; for (let i = 0; i < m.count; i++) { const e = m.instanceMatrix.array, k = i * 16, hx = Math.hypot(e[k], e[k + 2]), hz = Math.hypot(e[k + 8], e[k + 10]), x = e[k + 12], z = e[k + 14]; if (hz < 1.2 || Math.hypot(x - c.x, z - c.z) > 25) continue; const near = (l: any[], f: (q: any) => any) => (l ?? []).map((q: any) => ({ q, p: f(q) })).filter((r: any) => r.p && Math.hypot(r.p.x - x, r.p.z - z) < 0.6)[0]?.q; const v = near(T.sim?.vehicles, (q) => q), d = near(T.driving?.cars, (q) => q.v.object.position); o.push(`${x.toFixed(1)},${z.toFixed(1)} ${(hx * 2).toFixed(1)}x${(hz * 2).toFixed(1)} ${v ? `traffic ${v.id} ${v.vclass}` : ''} ${d ? `car ${d.id ?? ''} ${d.vclass} visible ${d.v.object.visible}` : ''}`); } return 'shades: ' + o.join(' | '); }));
    if (r) await p.screenshot({ path: path.join(OUT, `${shot}_${t ?? '1'}.png`), timeout: 240_000 }); console.log(s, r ?? 'no such shot in this branch');
  }
  await b.close();
}); process.exit(0);
