/**
 * A saved game as a player has it who has finished everything before mission N and pressed "Go there now" on the card after the last job.
 *   node tools/gameplay/storySave.cjs <built checkout> <out dir> <N[:tag[:side job]]>... [picks.json]     (picks.json: {"tag": {"dlg.x": index}}, "" for no tag)
 * All of them in one start of the game: each begins again from the save made right after New Game.
 * Nothing is typed into the state by hand: in the real build, after New Game, each earlier job's dialogues are walked by the game's own
 * runDialogue (silent) with the choices of picks.json ({"dlg.x": index}, else the first open one), its objectives' and rewards' effects go
 * through the game's own apply / payOut, by the lead who plays that step. Then the clock of the "next job" card, the last job's place, and
 * SaveManager's own save, exported as the game's export file. What it does not have: wounds, spent ammunition, side jobs.
 * Out: save_mN.t74save.json, save_mN.md (what was picked, flags, money, place, clock). Played with BOT_SAVE=<file> storyRun.cjs.
 */
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [W, OUT, ...rest] = process.argv.slice(2), PICKS = rest.find((x) => x.endsWith('.json')), specs = rest.filter((x) => x !== PICKS).map((x) => { const [n, t = '', side = ''] = x.split(':'); return { N: Number(n), t, side }; }); if (!specs.length) { console.error('usage: storySave.cjs <built> <out> <mission> [picks.json]'); process.exit(2); }
const all = PICKS ? JSON.parse(fs.readFileSync(PICKS, 'utf8')) : {}, PORT = 4950 + Math.floor(Math.random() * 40);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true }), kill = () => { try { process.kill(-srv.pid); } catch {} }; process.on('exit', kill);
  const BASE = `http://localhost:${PORT}/`; for (let i = 0; i < 90; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => console.log('page:', e.message.slice(0, 200)));
  await p.goto(`${BASE}?webgl=1&quality=low&dpr=0.5&seed=1974`, { timeout: 180000 });
  await p.waitForFunction(() => window.__T74?.screen === 'title', null, { timeout: 300000, polling: 1000 });
  await p.getByText(/^new game$/i).first().waitFor({ timeout: 300000 });
  await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^new game$/i.test(x.textContent.trim())).click());
  for (let i = 0; i < 60; i++) { const s = await p.evaluate(() => window.__T74.screen); if (s === 'play') break; if (s === 'cutscene') { await p.keyboard.down('Enter'); await p.waitForTimeout(2500); await p.keyboard.up('Enter'); } await p.waitForTimeout(700); }
  await p.waitForFunction(() => window.__T74.missions && window.__T74.gameplay?.g, null, { timeout: 200000, polling: 1000 });
  await p.evaluate(async () => { const T = window.__T74, f = T.postfx; if (f) f.render = () => undefined; if (T.missions.active) T.missions.abandon(); await (T.saves ?? T.host.saves).save('slot-3'); }); // nobody looks: nothing is drawn
  for (const { N, t, side } of specs) { /* an encounter of the street has its hours and its reach in its trigger file */ const enc = (() => { if (!side) return null; const dir = path.join(W, 'content/triggers'); for (const f of fs.readdirSync(dir)) { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if ((d.do ?? []).some((q) => q.type === 'encounter' && q.spec === `mission.${side}`)) return { time: d.when?.time?.[0] ?? null, reach: d.volume?.radius ?? 40 }; } return null; })();
    const picks = all[t] ?? {}, tag = `${t ? `_${t}` : ''}${side ? `_${side}` : ''}`; for (let skip = 0; skip < 5; skip++) try { // (a corner under a deep roof: the next one)
  const r = await p.evaluate(async ({ N, picks, side, skip, enc }) => {
    const T = window.__T74, m = T.missions, saves = T.saves ?? T.host?.saves, log = []; if (!saves) return { err: 'no save manager within reach' };
    if (m.active) m.abandon(); await saves.load('slot-3'); const tick = m.update, choose = m.host.choose, st = m.host.state(); m.update = () => {}; m.beginTriggered = () => false;
    const jobs = [...m.missions.values()].filter((x) => x.kind !== 'side' && x.number).sort((a, b) => a.number - b.number), before = jobs.filter((x) => x.number < N), me = side ? m.missions.get(`mission.${side}`) : jobs.find((x) => x.number === N); let place = null; if (!me) return { err: `no job ${side || N}` };
    const lead0 = T.party.activeId, spot = {};
    for (const d of before) { let lead = d.playAs ?? T.party.activeId; T.party.switchTo(lead);
      for (const [idx, o] of d.objectives.entries()) {
        const f = (k) => !!st.flags[k]; if (o.if && ![].concat(o.if).every((k) => (k[0] === '!' ? !f(k.slice(1)) : f(k)))) continue; if (o.when?.flag && !f(o.when.flag) || o.when?.notFlag && f(o.when.notFlag)) continue;
        if (o.type === 'switch_to') { lead = o.character; T.party.switchTo(lead); }
        const run = { def: d, idx, t: 0, total: 0, busy: true, skipped: 0 }; m.active = run;
        if (o.type === 'dialogue' && o.script) { m.host.choose = async (_t, view, ctx) => { const w = picks[o.script], k = w !== undefined && !view[w]?.disabled ? w : view.findIndex((v) => !v.disabled); log.push(`M${d.number} ${o.script}: "${view[k].text}"${w !== undefined && k !== w ? ' (the wanted one was closed)' : ''}`); return String(k); }; await m.runDialogue(o.script, run, true); }
        if (o.onComplete && !(o.optional && picks[`${d.id}#${o.id}`] === false)) m.apply(`${o.id} done`, o.onComplete);
        const at = o.route?.at(-1) ?? o.to ?? o.at ?? o.marker, w = at && m.where(at); if (w) { place = { ref: at, x: w.x, z: w.z }; spot[lead] = place; }
      }
      m.active = { def: d, idx: d.objectives.length, t: 0, total: 0 }; st.missions[d.id] = 'done'; m.payOut(d.rewards ?? {}); if (d.rewards?.setDate) T.worldClock.date = d.rewards.setDate; for (const k of [...m.applied.keys()]) if (k.startsWith(`${d.id}|`)) m.applied.delete(k); m.active = null; }
    m.host.choose = choose;
    const last = before.at(-1), rq = last?.requires ?? {}; if (rq.dateRange) T.worldClock.date = rq.dateRange[1]; const g = m.storyGap(); if (g) { T.worldClock.date = g.date; T.worldClock.minutes = g.minutes; }
    else if (me.requires?.dateRange) { T.worldClock.date = me.requires.dateRange[0]; const [h, mm] = (me.requires.timeWindow?.[0] ?? '09:00').split(':').map(Number); T.worldClock.minutes = h * 60 + mm; }
    if (side) { // a side job: a day on which it can be had, five minutes into its hours (at ten in the morning, when it has none), as after a night's sleep; the side jobs it asks for are done
      const q = me.requires ?? {}, next = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 864e5).toISOString().slice(0, 10), free = rq.dateRange && next(rq.dateRange[1]); if (free && g && free < g.date) T.worldClock.date = free; /* (the day between two story jobs, when there is one) */ if (q.dateRange && (T.worldClock.date < q.dateRange[0] || T.worldClock.date > q.dateRange[1])) T.worldClock.date = q.dateRange[0]; const [h, mm] = (q.timeWindow?.[0] ?? enc?.time ?? '09:55').split(':').map(Number); T.worldClock.minutes = h * 60 + mm + 5;
      for (const k of q.missionsDone ?? []) if (/side_/.test(k) && !String(st.missions[k] ?? '').startsWith('done')) { st.missions[k] = 'done'; const x = m.missions.get(k); if (x?.rewards) m.payOut(x.rewards); log.push(`${k}: done before it`); } }
    const who = me.playAs ?? (side && me.leads?.[0]?.startsWith('char.') && !me.leads.includes(T.party.activeId) ? me.leads[0] : T.party.activeId); T.party.switchTo(who); const was = spot[who] ?? place; let at = was;
    { // on a sidewalk corner near there, where no side job begins by itself (they do within 40 m): the last place is often the middle of a crossing
      const own = m.where(me.start.at ?? me.start.marker), auto = [...m.missions.values()].filter((x) => x.kind === 'side' && !m.triggered.has(x.id) && ['auto', 'enter_interior'].includes(x.start?.type) && m.status(x.id) === 'available').map((x) => m.where(x.start.at ?? x.start.marker)).filter(Boolean);
      const cross = [...new Set([...m.missions.values()].flatMap((x) => x.objectives.flatMap((o) => [o.at, o.to, ...(o.route ?? [])])).filter((r) => typeof r === 'string' && / & /.test(r) && !/&.*&/.test(r)).map((r) => r.split(',')[0]))], c = [];
      for (const r of cross) for (const k of ['NW', 'NE', 'SW', 'SE']) { const ref = `${r}, ${k} corner`, w = m.where(ref), mid = m.where(r); if (!w || !mid || Math.hypot(w.x - mid.x, w.z - mid.z) < 5) continue; const d = Math.min(1e9, ...auto.map((q) => Math.hypot(q.x - w.x, q.z - w.z))), o = own ? Math.hypot(own.x - w.x, own.z - w.z) : 1e9; if (d > 60 && o > Math.max(60, (enc?.reach ?? 0) + 15)) c.push({ ref, x: w.x, z: w.z, far: side && own ? o : Math.hypot(w.x - was.x, w.z - was.z) }); }
      c.sort((a, b) => a.far - b.far); if (!c[skip]) return { err: 'no clear corner' }; at = c[skip]; }
    
    const y = (at && T.heightAt ? T.heightAt(at.x, at.z) : 0) + 6; /* the missions stand still until the save is written: M23 began by itself meanwhile, and the save said it ran */ if (at) { T.player.teleport(at.x, y + 2, at.z, 0); T.player.active = false; }
    return { log, gap: g, next: me.id, who, at, date: T.worldClock.date, minutes: T.worldClock.minutes, flags: Object.keys(st.flags).filter((k) => st.flags[k]), act: st.act, rel: st.relationships, money: Object.fromEntries([...T.party.leads.keys()].map((l) => [l, T.gameplay.g.inv.ensure(l).money / 100])), done: before.length };
  }, { N: Number(N), picks, side, skip, enc });
  if (r.err) throw new Error(r.err);
  for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.__T74.player.active)) break; }
  await p.evaluate(() => { const T = window.__T74, P = T.player.pos, down = (y) => T.physics.ray(P.x, y, P.z, 0, -1, 0, 20, T.player.collider); const top = (T.heightAt?.(P.x, P.z) ?? 0) + 7; let d = down(top); /* from under the lowest roofs down to the street, through awnings */ for (let q; d !== null && (q = down(top - d - 0.6)) !== null && q > 1.2; ) d += 0.6 + q; if (d !== null && Math.abs(top - d - P.y) > 0.5) T.player.teleport(P.x, top - d + 0.3, P.z, 0); }); await p.waitForTimeout(3000);
  const out = await p.evaluate(async () => { const T = window.__T74, s = T.saves ?? T.host.saves; const bad = Object.entries(T.missions.host.state().missions).filter(([, v]) => !String(v).startsWith('done')); if (bad.length || T.missions.active) throw new Error(`a job is not finished in this save: ${JSON.stringify(bad)}`); if (Math.abs(T.player.pos.y - (T.heightAt?.(T.player.pos.x, T.player.pos.z) ?? 0)) > 2.5) throw new Error(`not on the street: height ${T.player.pos.y.toFixed(1)}`); await s.save('slot-1'); delete T.missions.update; delete T.missions.beginTriggered; const f = await s.exportSlot('slot-1'), P = T.player.pos; return { text: f.text, at: [P.x, P.y, P.z].map((v) => +v.toFixed(1)), avail: T.missions.storyGap() }; });
  fs.writeFileSync(path.join(OUT, `save_m${N}${tag}.t74save.json`), out.text);
  fs.writeFileSync(path.join(OUT, `save_m${N}${tag}.md`), [`Saved game before ${side ? `the side job ${side}, after M${N - 1}` : `M${N}`} (${r.next}), made by storySave.cjs: ${r.done} main jobs done, no side jobs${side ? ' but those it asks for' : ''}.`, '', `- Clock: ${r.date} ${Math.floor(r.minutes / 60)}:${String(r.minutes % 60).padStart(2, '0')} (${r.gap ? 'as the card "Go there now" sets it' : 'the start of its window; no card, the day is the same'}), act ${r.act}`, `- Lead ${r.who} at ${out.at} (${r.at?.ref}: the nearest corner to where the lead last was, ${Math.round(r.at?.far ?? 0)} m, that is clear of side jobs' starts)`, `- Money: ${JSON.stringify(r.money)}`, `- Flags: ${r.flags.join(', ')}`, '- Choices:', ...r.log.map((l) => `  - ${l}`), ''].join('\n'));
  console.log(`M${N}${tag} ${r.date} ${r.who} at ${out.at} (${r.at.ref}, ${Math.round(r.at.far)} m), ${r.log.length} choices, ${r.flags.length} flags`); break; } catch (e) { console.log(`${tag || N} try ${skip + 1}: ${e.message.slice(0, 160)}`); }
  }
  await b.close(); kill(); process.exit(0);
})().catch((e) => { console.error('FAILED', e.message.slice(0, 600)); process.exit(1); });
