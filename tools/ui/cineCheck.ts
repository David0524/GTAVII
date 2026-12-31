/**
 * Checks cutscenes by measurement, on the running game: at every line and every shot, is the speaker in frame and not behind
 * something, is their face lit, is anything over the lens, is the camera level, did a wall or a person move the lens.
 *   npx tsx tools/ui/cineCheck.ts [id ...] [--port 5270] [--high] [--out dir] [--shots] [--jobs 3]   (every staged scene by default)
 * Writes <out>/<id>.json and prints the faults. --shots keeps a small picture of each moment. All branches of a choice are walked.
 */
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { withServer } from './shots';
const ROOT = path.resolve(import.meta.dirname, '../..'), args = process.argv.slice(2), opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const vals = new Set([opt('--port'), opt('--out'), opt('--jobs')]), ids = args.filter((x) => !x.startsWith('--') && !vals.has(x)), LAY = path.join(ROOT, 'content/cutscenes/layout');
const all = ids.length ? ids : fs.readdirSync(LAY).map((f) => f.replace('.layout.json', '')), OUT = opt('--out') ?? path.join(ROOT, 'shots/check'); fs.mkdirSync(OUT, { recursive: true });
const J = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
await withServer(async (base) => {
  const queue = [...all], jobs = Number(opt('--jobs') ?? 1);
  const work = async () => { for (let id = queue.shift(); id; id = queue.shift()) {
    const t0 = Date.now(), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }); await ctx.addInitScript('globalThis.__name = (f) => f; Element.prototype.requestPointerLock = async function () {}'); // a locked mouse floods this browser with move events
      const page = await ctx.newPage(), script = J(path.join(ROOT, 'content/cutscenes', id + '.json')), lay = J(path.join(LAY, id + '.layout.json'));
      page.setDefaultTimeout(300_000);
      const errors: string[] = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
      await page.goto(`${base}/?title=0&quality=${args.includes('--high') ? 'high' : 'low'}&look=hdr${script.time ? `&time=${script.time}` : ''}`);
      await page.waitForFunction(() => { const T = (window as any).__T74; return T?.ui?.cinema?.host?.actors && T.ui.state !== 'loading'; }, null, { timeout: 600_000, polling: 1000 });
      await page.waitForFunction(() => { const c = (window as any).__T74.ui.cinema; return c.playing && /opening/.test(c.scene?.id ?? ''); }, null, { timeout: 300_000 }).then(() => page.evaluate(() => (window as any).__T74.ui.cinema.stop(true)), () => undefined);
      await page.waitForFunction(() => (window as any).__T74.ui.state === 'play', null, { timeout: 60_000 }).catch(() => undefined);
      const flags = [...new Set((JSON.stringify(script).match(/"flag(\.[a-z0-9_]+)+"/g) ?? []).map((s) => s.slice(1, -1)))];
      const y = (Object.values(lay.shots) as any[]).flatMap((s) => Object.values(s.actors ?? {})).flatMap((q: any) => q.keys ?? []).find((k: any) => k.y !== undefined)?.y;
      if (lay.anchor) { await page.evaluate(([x, yy, z]) => { const P = (window as any).__T74.player; P.teleport(x!, yy ?? P.pos.y + 2, z!, 0); }, [lay.anchor.x + (lay.interior ? 0 : 2), lay.interior ? (y ?? 1) + 0.6 : null, lay.anchor.z + (lay.interior ? 0 : 2)]); await page.waitForTimeout(9000); }
      const runs: { pick: number | null; flag: string | null }[] = [{ pick: 0, flag: null }]; const hold = script.shots.find((s: any) => s.waitFor === 'choice');
      const opts = Math.max(0, ...script.shots.map((s: any) => (s.showIf?.option ?? -1) + 1)); for (let k = 1; k < opts; k++) runs.push({ pick: k, flag: null });
      for (const s of script.shots) if (s.showIf?.flag) runs.push({ pick: 0, flag: `${s.showIf.flag}=${s.showIf.value ?? true}` });
      const done = new Set<string>(), out: any[] = [];
      for (const run of runs) {
        const [fl, fv] = (run.flag ?? '').split('=');
        await page.evaluate(`(() => { const h = window.__T74.ui.cinema.host; h.__flag ??= h.flag?.bind(h); h.flag = (n) => n === ${JSON.stringify(fl)} ? ${fv ?? 'false'} : ${JSON.stringify(flags)}.includes(n) && ${!!fl} ? false : h.__flag?.(n); })()`);
        await page.evaluate((sid) => { const T = (window as any).__T74, h = T.missions?.host; if (h) h.askWait = async () => false; /* "Wait until 8:15 PM?" lay over every picture (M15) */ T.ui.Modal?.current?.hide?.(); void T.ui.playCutscene(sid, { paused: true }); }, id);
        await page.waitForFunction((sid) => { const c = (window as any).__T74.ui.cinema; return c?.playing && c.tl && c.cam && c.scene?.id === `cut.${sid}`; }, id, { timeout: 240_000, polling: 200 });
        if (hold && run.pick !== null) await page.evaluate((k) => { const c = (window as any).__T74.ui.cinema; for (const s of c.tl.shots.filter((q: any) => q.waitFor === 'choice')) c.pick(s.choices, k); }, run.pick);
        await page.evaluate(`import('/tools/ui/cineCheckPage.ts')`); await page.waitForFunction(() => !!(window as any).__cineCheck);
        const marks = await page.evaluate(() => { const tl = (window as any).__T74.ui.cinema.tl; /* a lens that travels is looked at as it starts and where it arrives too: M1's crane ended in a tree */ const ends = (s: any, st: number) => { const k = (s.camera?.keys ?? []).filter((q: any) => q.pos[0] || q.pos[2]), a = k[0]?.pos, b = k[k.length - 1]?.pos; return s.camera?.fromGameplay || s.camera?.toGameplay || !a || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1 ? [] : [[s.id, '#start', st + 0.1], [s.id, '#end', st + s.durationSec - 0.1]]; }; return tl.shots.flatMap((s: any, i: number) => { const st = tl.shotStart[i], L = tl.lines.filter((l: any) => l.shot === s.id).map((l: any) => [s.id, l.ref, (l.t0 + Math.min(l.t1, st + s.durationSec)) / 2]); return s.waitFor === 'choice' ? [[s.id, '', st + Math.max(0.1, s.durationSec - 0.3)]] : [...(L.length ? L : [[s.id, '', st + s.durationSec * 0.5]]), ...ends(s, st)]; }) as [string, string, number][]; }); marks.sort((x, y) => (x[1] || !script.shots.find((q: any) => q.id === x[0])?.waitFor ? 0 : 1) - (y[1] || !script.shots.find((q: any) => q.id === y[0])?.waitFor ? 0 : 1)); // the hold last: its list stays up until it is answered
        for (const [sid, ref, t] of marks) {
          const key = `${sid}|${ref}`; if (done.has(key)) continue; done.add(key);
          // run into the moment, so hands, looks and clips have settled; hold it there while links and rooms finish
          const r = await page.evaluate((tt) => new Promise<any>((res) => { const T = (window as any).__T74, c = T.ui.cinema; c.setPaused(false); c.seek(tt); const born = performance.now(); let ok = 0, n = 0;
            const iv = setInterval(() => { c.seek(tt); n++; if (T.world?.idle && (T.links?.pending?.() ?? 0) === 0) ok++; else ok = 0; if ((ok >= 6 && n >= 8) || performance.now() - born > 60000) { clearInterval(iv); c.seek(tt); const hold = (window as any).__hold = setInterval(() => c.seek(tt), 60); void hold; requestAnimationFrame(() => requestAnimationFrame(() => { const q = (window as any).__cineCheck(); q.waited = Math.round(performance.now() - born); res(q); })); } }, 160); }), t);
          // does the mouth move with the words: let the line play for a second and a half
          if (ref && !ref.startsWith('#')) { const mouth = await page.evaluate((tt) => new Promise<any>((res) => { const W = window as any, c = W.__T74.ui.cinema; clearInterval(W.__hold); c.seek(Math.max(0, tt - 0.8)); const v: number[] = [], at = new Set<number>(); let none = false; const t1 = performance.now(), iv = setInterval(() => { const m = W.__cineMouth(); if (m === null) none = true; else if (m !== undefined) { v.push(m); at.add(c.t); } if ((performance.now() - t1 > 1600 && (none || at.size >= 8)) || performance.now() - t1 > 9000 /* a slow machine draws few frames: wait for eight */) { clearInterval(iv); W.__hold = setInterval(() => c.seek(tt), 60); res(v.length && at.size >= 5 ? +(Math.max(...v) - Math.min(...v)).toFixed(2) : none ? null : undefined); } }, 50); }), t);
            r.m.mouth = mouth; if (typeof mouth === 'number' && mouth < 0.05) r.faults.push(`${r.speaker}'s mouth does not move`); await page.waitForTimeout(500); }
          if (out.length % 4 === 0) { const [c0, c1] = await page.evaluate(() => new Promise<any>((res) => { const W = window as any, p = W.__cineCrowd(); setTimeout(() => res([p, W.__cineCrowd()]), 1500); })); const mv = Object.keys(c0).filter((k) => c1[k] && c0[k][2] > 0.3), still = mv.filter((k) => Math.hypot(c0[k][0] - c1[k][0], c0[k][1] - c1[k][1]) < 0.02); r.m.crowd = [Object.keys(c0).length, mv.length, still.length]; if (mv.length > 2 && still.length > mv.length / 2) r.faults.push(`${still.length} of ${mv.length} walkers in the background stand frozen`); }
          out.push(r); if (args.includes('--shots')) await page.screenshot({ path: path.join(OUT, `${id}_${sid}_${out.length}.png`), timeout: 120_000 }).catch(() => undefined);
          await page.evaluate(() => clearInterval((window as any).__hold)); // held on the moment until its picture is taken
        }
        await page.evaluate(() => (window as any).__T74.ui.cinema.stop(true)); await page.waitForFunction(() => (window as any).__T74.ui.state === 'play', null, { timeout: 60_000 }).catch(() => undefined);
      }
      fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ id, out, errors: [...new Set(errors)] }, null, 1));
      console.log(`== ${id}: ${out.length} moments, ${out.filter((r) => r.faults.length).length} with faults, ${Math.round((Date.now() - t0) / 1000)} s`); for (const r of out) if (r.faults.length) console.log(`  ${r.shot} @${r.t}s ${r.line ? `"${r.line.slice(0, 40)}"` : ''} ${r.faults.join('; ')}`); for (const x of new Set(errors)) console.log('  console:', x);
    } catch (e) { console.log(`== ${id}: FAILED ${(e as Error).message.slice(0, 200)}`); }
    await browser.close();
  } };
  await Promise.all(Array.from({ length: jobs }, async (_, k) => { await new Promise((r) => setTimeout(r, k * 20000)); await work(); })); // one server per checkout (its lock), so the scenes share it
});
